import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, of, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Club } from '../../models/club';
import { User, UserRegistrationInput } from '../../models/user';
import { jsonLdHeaders, jsonLdWriteHeaders } from '../api/api-headers';
import { relationId } from '../api/json-ld';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private readonly currentUserSignal = signal<User | null>(null);
  private readonly initializedSignal = signal(false);

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly initialized = this.initializedSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUserSignal() !== null);
  readonly isAdmin = computed(() => this.currentUserSignal()?.roles.includes('ROLE_ADMIN') ?? false);
  readonly managedClubId = computed(() => relationId(this.currentUserSignal()?.managedClub ?? null));
  readonly followedClubIds = computed<Set<string>>(() => {
    const clubs = this.currentUserSignal()?.followedClubs ?? [];
    const ids = new Set<string>();
    for (const entry of clubs) {
      const id = relationId(entry);
      if (id) ids.add(id);
    }
    return ids;
  });

  managesClub(clubId: string | null | undefined): boolean {
    return !!clubId && this.managedClubId() === clubId;
  }

  followsClub(clubId: string | null | undefined): boolean {
    return !!clubId && this.followedClubIds().has(clubId);
  }

  followClub(club: Club): Observable<void> {
    return this.http.post<void>(`${this.base}/club/${club.id}/follow`, null).pipe(
      tap(() => {
        this.currentUserSignal.update((user) => {
          if (!user) return user;
          const existing = user.followedClubs ?? [];
          if (existing.some((c) => relationId(c) === club.id)) return user;
          return { ...user, followedClubs: [...existing, club] };
        });
      }),
    );
  }

  unfollowClub(clubId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/club/${clubId}/follow`).pipe(
      tap(() => {
        this.currentUserSignal.update((user) => {
          if (!user) return user;
          const existing = user.followedClubs ?? [];
          return {
            ...user,
            followedClubs: existing.filter((c) => relationId(c) !== clubId),
          };
        });
      }),
    );
  }

  login(username: string, password: string): Observable<User | null> {
    return this.http
      .post(`${this.base}/login`, { username, password })
      .pipe(switchMap(() => this.refreshSession()));
  }

  register(payload: UserRegistrationInput): Observable<User> {
    return this.http.post<User>(`${this.base}/user/register`, payload, { headers: jsonLdWriteHeaders });
  }

  /**
   * Emails a password-reset link. The API answers 204 whether or not the address has an
   * account (so it can't be used to discover accounts), and 429 if asked too often.
   */
  requestPasswordReset(email: string): Observable<void> {
    return this.http.post<void>(
      `${this.base}/user/${encodeURIComponent(email.trim())}/password/reset/send`,
      null,
      { headers: jsonLdHeaders },
    );
  }

  /** Sets a new password using the one-time token from a reset email. */
  resetPassword(userId: string, token: string, newPassword: string): Observable<void> {
    return this.http.put<void>(
      `${this.base}/user/${encodeURIComponent(userId)}/password/reset`,
      { newPassword },
      { headers: jsonLdWriteHeaders.set('Authorization', `Bearer ${token}`) },
    );
  }

  /** Marks the email verified using the one-time token from a verification email. */
  verifyEmail(userId: string, token: string): Observable<void> {
    return this.http.put<void>(
      `${this.base}/user/${encodeURIComponent(userId)}/email/verify`,
      null,
      { headers: jsonLdHeaders.set('Authorization', `Bearer ${token}`) },
    );
  }

  /** Emails a fresh verification link. 204 on success, 429 if asked too often. */
  resendVerificationEmail(userId: string): Observable<void> {
    return this.http.post<void>(
      `${this.base}/user/${encodeURIComponent(userId)}/email/verify/send`,
      null,
      { headers: jsonLdHeaders },
    );
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(`${this.base}/logout`, {})
      .pipe(tap(() => this.currentUserSignal.set(null)));
  }

  /** Fetches the current session from the httpOnly cookie. Called on app init and after login. */
  refreshSession(): Observable<User | null> {
    return this.http.get<User>(`${this.base}/user/me`, { headers: jsonLdHeaders }).pipe(
      tap((user) => this.currentUserSignal.set(user)),
      catchError(() => {
        this.currentUserSignal.set(null);
        return of(null);
      }),
      tap(() => this.initializedSignal.set(true)),
    );
  }
}
