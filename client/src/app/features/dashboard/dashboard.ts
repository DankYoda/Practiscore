import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { API_DATE_TIMEZONE } from '../../core/api/api-date';
import { ApiError, toApiError } from '../../core/api/http-error';
import { downloadGatheringIcs } from '../../core/calendar/ics';
import { relationId } from '../../core/api/json-ld';
import { ErrorMessage } from '../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../core/ui/loading-spinner/loading-spinner';
import { Club } from '../../models/club';
import { Gathering } from '../../models/gathering';
import { Registration } from '../../models/registration';
import { ClubService } from '../clubs/club.service';
import { formatLocalDay } from '../gatherings/gathering-discovery';
import { GatheringService } from '../gatherings/gathering.service';
import { RegistrationService } from '../registrations/registration.service';
import { buildDashboardSummary, RegisteredGatheringItem } from './dashboard.helpers';

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    DatePipe,
    CurrencyPipe,
    MatButtonModule,
    MatIconModule,
    ErrorMessage,
    LoadingSpinner,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  protected readonly dateTimezone = API_DATE_TIMEZONE;
  protected readonly todayDay = formatLocalDay(new Date());

  protected readonly auth = inject(AuthService);
  private readonly gatheringService = inject(GatheringService);
  private readonly registrationService = inject(RegistrationService);
  private readonly clubService = inject(ClubService);

  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly gatherings = signal<Gathering[]>([]);
  protected readonly registrations = signal<Registration[]>([]);
  protected readonly clubs = signal<Club[]>([]);

  protected readonly confirmingWithdrawId = signal<string | null>(null);
  protected readonly withdrawingId = signal<string | null>(null);
  protected readonly actionError = signal<ApiError | null>(null);

  protected readonly resendingVerify = signal(false);
  protected readonly verifySent = signal(false);
  protected readonly verifyError = signal<ApiError | null>(null);

  protected readonly homeClubId = computed(() =>
    relationId(this.auth.currentUser()?.homeClub ?? null),
  );

  protected readonly displayName = computed(() => {
    const user = this.auth.currentUser();
    if (!user) return '';
    return user.firstName?.trim() || user.username;
  });

  protected readonly summary = computed(() =>
    buildDashboardSummary(
      this.gatherings(),
      this.registrations(),
      this.clubs(),
      this.homeClubId(),
      this.todayDay,
      this.auth.followedClubIds(),
    ),
  );

  ngOnInit(): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId) {
      this.loading.set(false);
      return;
    }

    forkJoin({
      gatherings: this.gatheringService.list(),
      registrations: this.registrationService.listForUser(userId),
      clubs: this.clubService.list(),
    }).subscribe({
      next: ({ gatherings, registrations, clubs }) => {
        this.gatherings.set(gatherings);
        this.registrations.set(registrations);
        this.clubs.set(clubs);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.loading.set(false);
      },
    });
  }

  protected requestWithdraw(registrationId: string): void {
    this.actionError.set(null);
    this.confirmingWithdrawId.set(registrationId);
  }

  protected cancelWithdrawPrompt(): void {
    this.confirmingWithdrawId.set(null);
  }

  protected confirmWithdraw(item: RegisteredGatheringItem): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId) {
      return;
    }
    this.actionError.set(null);
    this.withdrawingId.set(item.registration.id);
    this.registrationService.cancel(userId, item.registration.id).subscribe({
      next: () => {
        this.registrations.update((list) => list.filter((r) => r.id !== item.registration.id));
        this.confirmingWithdrawId.set(null);
        this.withdrawingId.set(null);
      },
      error: (err) => {
        this.actionError.set(toApiError(err));
        this.withdrawingId.set(null);
      },
    });
  }

  protected downloadIcs(item: RegisteredGatheringItem): void {
    const eventUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/matches/${item.gathering.id}`
        : null;
    downloadGatheringIcs(item.gathering, {
      clubName: item.clubName,
      registration: item.registration,
      eventUrl,
    });
  }

  protected resendVerification(): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId || this.resendingVerify()) {
      return;
    }
    this.resendingVerify.set(true);
    this.verifyError.set(null);
    this.auth.resendVerificationEmail(userId).subscribe({
      next: () => {
        this.verifySent.set(true);
        this.resendingVerify.set(false);
      },
      error: (err) => {
        this.verifyError.set(toApiError(err));
        this.resendingVerify.set(false);
      },
    });
  }
}
