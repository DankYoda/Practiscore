import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/auth/auth.service';
import { API_DATE_TIMEZONE } from '../../../core/api/api-date';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { relationId } from '../../../core/api/json-ld';
import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { GatheringService } from '../../gatherings/gathering.service';
import { RegistrationService } from '../../registrations/registration.service';
import { ScoreService } from '../../scores/score.service';
import { ResultCard } from '../../scores/result-card/result-card';
import { ShareableResultCardData } from '../../scores/result-card/result-card-export';
import { publicShooterName } from '../../shooters/shooter-display';
import {
  computePersonalStats,
  MatchScoreSummary,
  summarizeMatchScore,
} from './personal-stats';

@Component({
  selector: 'app-my-scores',
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatIconModule,
    ErrorMessage,
    LoadingSpinner,
    ResultCard,
  ],
  templateUrl: './my-scores.html',
  styleUrl: './my-scores.css',
})
export class MyScores implements OnInit {
  protected readonly dateTimezone = API_DATE_TIMEZONE;

  private readonly auth = inject(AuthService);
  private readonly gatheringService = inject(GatheringService);
  private readonly registrationService = inject(RegistrationService);
  private readonly scoreService = inject(ScoreService);

  protected readonly rows = signal<MatchScoreSummary[]>([]);
  protected readonly sharedGatheringId = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly stats = computed(() => computePersonalStats(this.rows()));

  protected readonly sharedCardData = computed<ShareableResultCardData | null>(() => {
    const gid = this.sharedGatheringId();
    const user = this.auth.currentUser();
    if (!gid || !user) return null;
    const row = this.rows().find((r) => r.gatheringId === gid && r.scores.length > 0);
    if (!row) return null;
    const g = row.gathering;
    return {
      shooterName: publicShooterName(user),
      matchName: g?.description ?? `Match #${row.gatheringId}`,
      matchType: g?.matchType ?? null,
      matchDate: g?.startDate ?? null,
      location: g ? `${g.city}, ${g.state}` : null,
      division: row.registration?.division ?? null,
      classification: row.registration?.classification ?? null,
      powerFactor: row.registration?.powerFactor ?? null,
      rank: row.rank,
      totalCompetitors: row.totalCompetitors,
      points: row.points,
      percentOfLeader: row.percentOfLeader,
      alphaPercent: row.alphaPercent,
      alpha: row.alpha,
      charlie: row.charlie,
      delta: row.delta,
      mike: row.mike,
      noShoot: row.noShoot,
    };
  });

  ngOnInit(): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId) {
      this.loading.set(false);
      return;
    }

    forkJoin({
      registrations: this.registrationService.listForUser(userId),
      gatherings: this.gatheringService.list().pipe(catchError(() => of([] as Gathering[]))),
    })
      .pipe(
        switchMap(({ registrations, gatherings }) => {
          const gatheringMap = new Map(gatherings.map((g) => [g.id, g]));
          const regByGathering = new Map<string, Registration>();
          for (const reg of registrations) {
            const gid = relationId(reg.gathering);
            if (gid && !regByGathering.has(gid)) {
              regByGathering.set(gid, reg);
            }
          }

          const gatheringIds = Array.from(regByGathering.keys());
          if (gatheringIds.length === 0) {
            return of([] as MatchScoreSummary[]);
          }

          return forkJoin(
            gatheringIds.map((gatheringId) =>
              forkJoin({
                allScores: this.scoreService
                  .listForGathering(gatheringId)
                  .pipe(catchError(() => of([]))),
                allRegs: this.registrationService
                  .listForGathering(gatheringId)
                  .pipe(catchError(() => of([]))),
              }).pipe(
                map(({ allScores, allRegs }) => {
                  const myScores = allScores.filter((s) => relationId(s.user) === userId);
                  return summarizeMatchScore(
                    gatheringId,
                    gatheringMap.get(gatheringId) ?? null,
                    regByGathering.get(gatheringId) ?? null,
                    userId,
                    myScores,
                    allScores,
                    allRegs,
                  );
                }),
              ),
            ),
          ).pipe(
            map((summaries) =>
              summaries.sort((a, b) =>
                (b.gathering?.startDate ?? '').localeCompare(a.gathering?.startDate ?? ''),
              ),
            ),
          );
        }),
      )
      .subscribe({
        next: (rows) => {
          this.rows.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(toApiError(err));
          this.loading.set(false);
        },
      });
  }

  protected toggleShare(gatheringId: string): void {
    this.sharedGatheringId.update((curr) => (curr === gatheringId ? null : gatheringId));
  }
}
