import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { Score } from '../../../models/score';
import { UserPublicProfile } from '../../../models/user';
import { RegistrationService } from '../../registrations/registration.service';
import { ScoreService } from '../../scores/score.service';
import { ShooterService } from '../../shooters/shooter.service';
import {
  availableSeasonYears,
  buildSeasonStandings,
  ClubMatchData,
} from './season-standings';

@Component({
  selector: 'app-club-season-standings',
  imports: [
    RouterLink,
    DecimalPipe,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    MatTableModule,
  ],
  templateUrl: './club-season-standings.html',
  styleUrl: './club-season-standings.css',
})
export class ClubSeasonStandings {
  private readonly scoreService = inject(ScoreService);
  private readonly registrationService = inject(RegistrationService);
  private readonly shooterService = inject(ShooterService);

  readonly gatherings = input<readonly Gathering[]>([]);

  protected readonly matchData = signal<ClubMatchData[]>([]);
  protected readonly shooters = signal<UserPublicProfile[]>([]);
  protected readonly loading = signal(false);

  protected readonly yearFilter = signal<number | null>(null);
  protected readonly matchTypeFilter = signal<string | null>(null);
  protected readonly divisionFilter = signal<string | null>(null);
  protected readonly bestNFilter = signal<number | null>(null);

  protected readonly columns = [
    'rank',
    'shooter',
    'division',
    'matches',
    'wins',
    'avgPercent',
    'avgAlpha',
    'seriesPoints',
  ];

  protected readonly years = computed(() => availableSeasonYears(this.matchData()));

  protected readonly matchTypes = computed(() =>
    Array.from(
      new Set(
        this.matchData()
          .filter((m) => m.scores.length > 0)
          .map((m) => m.gathering.matchType)
          .filter(Boolean),
      ),
    ).sort(),
  );

  protected readonly divisions = computed(() => {
    const divs = new Set<string>();
    for (const m of this.matchData()) {
      if (m.scores.length === 0) continue;
      if (this.matchTypeFilter() && m.gathering.matchType !== this.matchTypeFilter()) continue;
      for (const r of m.registrations) {
        if (r.division) divs.add(r.division);
      }
    }
    return Array.from(divs).sort();
  });

  protected readonly totalScoredMatches = computed(
    () => this.matchData().filter((m) => m.scores.length > 0).length,
  );

  protected readonly standings = computed(() =>
    buildSeasonStandings(this.matchData(), this.shooters(), {
      year: this.yearFilter(),
      matchType: this.matchTypeFilter(),
      division: this.divisionFilter(),
      bestN: this.bestNFilter(),
    }),
  );

  protected readonly hasActiveFilters = computed(
    () =>
      this.yearFilter() !== null ||
      this.matchTypeFilter() !== null ||
      this.divisionFilter() !== null ||
      this.bestNFilter() !== null,
  );

  constructor() {
    effect(() => {
      const list = this.gatherings().filter((g) => g.eventType !== 'class');
      if (list.length === 0) {
        this.matchData.set([]);
        return;
      }

      this.loading.set(true);
      forkJoin({
        shooters: this.shooterService.list().pipe(catchError(() => of([] as UserPublicProfile[]))),
        matches: forkJoin(
          list.map((gathering) =>
            forkJoin({
              scores: this.scoreService
                .listForGathering(gathering.id)
                .pipe(catchError(() => of([] as Score[]))),
              registrations: this.registrationService
                .listForGathering(gathering.id)
                .pipe(catchError(() => of([] as Registration[]))),
            }).pipe(map(({ scores, registrations }) => ({ gathering, scores, registrations }))),
          ),
        ),
      }).subscribe({
        next: ({ shooters, matches }) => {
          this.shooters.set(shooters);
          this.matchData.set(matches);
          const yrs = availableSeasonYears(matches);
          if (yrs.length > 0 && this.yearFilter() === null) {
            this.yearFilter.set(yrs[0]);
          }
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
    });
  }

  protected clearFilters(): void {
    this.yearFilter.set(null);
    this.matchTypeFilter.set(null);
    this.divisionFilter.set(null);
    this.bestNFilter.set(null);
  }
}
