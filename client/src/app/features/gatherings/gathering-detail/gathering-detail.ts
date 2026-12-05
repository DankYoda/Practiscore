import { ClassificationLabelPipe } from '../../../core/reference/classification';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { AuthService } from '../../../core/auth/auth.service';
import { API_DATE_TIMEZONE } from '../../../core/api/api-date';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { buildGoogleCalendarUrl, downloadGatheringIcs } from '../../../core/calendar/ics';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { relationId } from '../../../core/api/json-ld';
import { Gathering } from '../../../models/gathering';
import { MatchType } from '../../../models/match-reference';
import { Registration } from '../../../models/registration';
import { Score } from '../../../models/score';
import { UserPublicProfile } from '../../../models/user';
import { GatheringService } from '../gathering.service';
import { MatchReferenceService } from '../match-reference.service';
import {
  buildSquadGroups,
  formatLocalDay,
  getCapacitySummary,
  getRegistrationStatus,
  isPastGathering,
  isRegistrationOpen,
} from '../gathering-discovery';
import { SquadBoard } from '../squad-board/squad-board';
import { MatchBook } from '../match-book/match-book';
import { RegistrationService } from '../../registrations/registration.service';
import { ScoreService } from '../../scores/score.service';
import { publicShooterName } from '../../shooters/shooter-display';
import { ShooterService } from '../../shooters/shooter.service';

@Component({
  selector: 'app-gathering-detail',
  imports: [
    ClassificationLabelPipe,
    RouterLink,
    DatePipe,
    CurrencyPipe,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatMenuModule,
    MatTableModule,
    MatTabsModule,
    ErrorMessage,
    LoadingSpinner,
    SquadBoard,
    MatchBook,
  ],
  templateUrl: './gathering-detail.html',
  styleUrl: './gathering-detail.css',
})
export class GatheringDetail implements OnInit {
  /** Match dates are UTC calendar days; see api-date.ts. */
  protected readonly dateTimezone = API_DATE_TIMEZONE;
  protected readonly todayDay = formatLocalDay(new Date());

  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly gatheringService = inject(GatheringService);
  private readonly matchReferenceService = inject(MatchReferenceService);
  private readonly registrationService = inject(RegistrationService);
  private readonly scoreService = inject(ScoreService);
  private readonly shooterService = inject(ShooterService);
  protected readonly auth = inject(AuthService);

  protected readonly gathering = signal<Gathering | null>(null);
  protected readonly registrations = signal<Registration[]>([]);
  protected readonly scores = signal<Score[]>([]);
  protected readonly matchType = signal<MatchType | null>(null);
  protected readonly shooters = signal<UserPublicProfile[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly editingRegistration = signal(false);
  protected readonly savingRegistration = signal(false);
  protected readonly confirmingWithdraw = signal(false);
  protected readonly withdrawing = signal(false);
  protected readonly registrationError = signal<ApiError | null>(null);

  protected readonly editForm = this.fb.group({
    division: this.fb.nonNullable.control('', Validators.required),
    classification: this.fb.nonNullable.control('', Validators.required),
    powerFactor: this.fb.nonNullable.control('MINOR', Validators.required),
    memberNumber: this.fb.nonNullable.control('', Validators.required),
    squad: this.fb.control<number | null>(null),
  });

  protected readonly clubId = computed(() => {
    const g = this.gathering();
    return g ? this.gatheringService.clubIdOf(g) : null;
  });

  protected readonly shooterNames = computed<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const s of this.shooters()) {
      map[s.id] = publicShooterName(s);
    }
    const me = this.auth.currentUser();
    if (me && !map[me.id]) {
      map[me.id] = publicShooterName(me);
    }
    return map;
  });

  protected readonly myRegistration = computed<Registration | null>(() => {
    const userId = this.auth.currentUser()?.id;
    if (!userId) {
      return null;
    }
    return this.registrations().find((r) => relationId(r.user) === userId) ?? null;
  });

  protected readonly isAlreadyRegistered = computed(() => this.myRegistration() !== null);

  protected readonly isPast = computed(() => {
    const g = this.gathering();
    return g ? isPastGathering(g, this.todayDay) : false;
  });

  protected readonly capacitySummary = computed(() => {
    const g = this.gathering();
    return g ? getCapacitySummary(g, this.registrations().length) : null;
  });

  protected readonly registrationStatus = computed(() => {
    const g = this.gathering();
    return g ? getRegistrationStatus(g, this.todayDay, this.registrations().length) : null;
  });

  protected readonly canRegister = computed(
    () =>
      this.auth.isAuthenticated() &&
      !this.isAlreadyRegistered() &&
      isRegistrationOpen(this.registrationStatus()),
  );

  protected readonly squadGroups = computed(() => {
    const g = this.gathering();
    return g ? buildSquadGroups(g, this.registrations()) : [];
  });

  protected readonly squadOptions = computed(() =>
    this.squadGroups().filter((group) => group.squadNumber !== null),
  );

  protected readonly hasSquads = computed(() => this.squadGroups().length > 0);

  protected readonly registrationColumns = computed(() =>
    this.hasSquads()
      ? ['shooter', 'squad', 'division', 'classification', 'memberNumber']
      : ['shooter', 'division', 'classification', 'memberNumber'],
  );

  protected readonly scoreColumns = ['shooter', 'alpha', 'charlie', 'delta', 'mike', 'noShoot'];

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.gatheringService.getById(id).subscribe({
      next: (gathering) => {
        if (!gathering) {
          this.error.set({ status: 404, title: 'Match not found' });
          this.loading.set(false);
          return;
        }
        this.gathering.set(gathering);
        forkJoin({
          registrations: this.registrationService
            .listForGathering(id)
            .pipe(catchError(() => of([]))),
          scores: this.scoreService.listForGathering(id).pipe(catchError(() => of([]))),
          shooters: this.shooterService.list().pipe(catchError(() => of([]))),
          matchTypes: this.matchReferenceService.listMatchTypes().pipe(catchError(() => of([]))),
        }).subscribe({
          next: ({ registrations, scores, shooters, matchTypes }) => {
            this.registrations.set(registrations);
            this.scores.set(scores);
            this.shooters.set(shooters);
            this.matchType.set(matchTypes.find((mt) => mt.name === gathering.matchType) ?? null);
            this.loading.set(false);
          },
          error: () => {
            this.loading.set(false);
          },
        });
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.loading.set(false);
      },
    });
  }

  protected shooterLabel(userRef: Registration['user']): string {
    const id = relationId(userRef) ?? '';
    return this.shooterNames()[id] || id;
  }

  protected startEditRegistration(): void {
    const reg = this.myRegistration();
    if (!reg) {
      return;
    }
    this.registrationError.set(null);
    this.confirmingWithdraw.set(false);
    this.editForm.setValue({
      division: reg.division ?? '',
      classification: reg.classification ?? '',
      powerFactor: reg.powerFactor ?? 'MINOR',
      memberNumber: reg.memberNumber ?? '',
      squad: reg.squad ?? null,
    });
    this.editingRegistration.set(true);
  }

  protected cancelEditRegistration(): void {
    this.editingRegistration.set(false);
    this.registrationError.set(null);
  }

  protected saveRegistration(): void {
    const userId = this.auth.currentUser()?.id;
    const reg = this.myRegistration();
    if (!userId || !reg || this.editForm.invalid) {
      return;
    }
    this.savingRegistration.set(true);
    this.registrationError.set(null);
    const raw = this.editForm.getRawValue();
    this.registrationService
      .patch(userId, reg.id, {
        division: raw.division,
        classification: raw.classification,
        powerFactor: raw.powerFactor,
        memberNumber: raw.memberNumber,
        squad: raw.squad ?? null,
      })
      .subscribe({
        next: (updated) => {
          this.registrations.update((list) =>
            list.map((r) => (r.id === updated.id ? updated : r)),
          );
          this.savingRegistration.set(false);
          this.editingRegistration.set(false);
        },
        error: (err) => {
          this.registrationError.set(toApiError(err));
          this.savingRegistration.set(false);
        },
      });
  }

  protected switchSquad(squadNumber: number | null): void {
    const userId = this.auth.currentUser()?.id;
    const reg = this.myRegistration();
    if (!userId || !reg || this.savingRegistration()) {
      return;
    }
    this.savingRegistration.set(true);
    this.registrationError.set(null);
    this.registrationService.patch(userId, reg.id, { squad: squadNumber }).subscribe({
      next: (updated) => {
        this.registrations.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
        this.savingRegistration.set(false);
      },
      error: (err) => {
        this.registrationError.set(toApiError(err));
        this.savingRegistration.set(false);
      },
    });
  }

  protected confirmWithdrawRegistration(): void {
    const userId = this.auth.currentUser()?.id;
    const reg = this.myRegistration();
    if (!userId || !reg) {
      return;
    }
    this.withdrawing.set(true);
    this.registrationError.set(null);
    this.registrationService.cancel(userId, reg.id).subscribe({
      next: () => {
        this.registrations.update((list) => list.filter((r) => r.id !== reg.id));
        this.withdrawing.set(false);
        this.confirmingWithdraw.set(false);
        this.editingRegistration.set(false);
      },
      error: (err) => {
        this.registrationError.set(toApiError(err));
        this.withdrawing.set(false);
      },
    });
  }

  protected readonly googleCalendarUrl = computed(() => {
    const g = this.gathering();
    if (!g) return '';
    return buildGoogleCalendarUrl(g, {
      registration: this.myRegistration(),
      eventUrl: typeof window !== 'undefined' ? window.location.href : null,
    });
  });

  protected downloadCalendar(): void {
    const g = this.gathering();
    if (!g) return;
    downloadGatheringIcs(g, {
      registration: this.myRegistration(),
      eventUrl: typeof window !== 'undefined' ? window.location.href : null,
    });
  }

  relationId = relationId;
}
