import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { Score } from '../../../models/score';
import { UserPublicProfile } from '../../../models/user';
import { GatheringService } from '../../gatherings/gathering.service';
import { RegistrationService } from '../../registrations/registration.service';
import { ShooterService } from '../../shooters/shooter.service';
import { ScoreService } from '../score.service';
import { ResultCard } from '../result-card/result-card';
import { ShareableResultCardData } from '../result-card/result-card-export';
import {
  buildLeaderboard,
  LeaderboardRow,
  LeaderboardSortKey,
  SHOOTER_CATEGORIES,
  SortDirection,
} from '../leaderboard';

@Component({
  selector: 'app-gathering-scores',
  imports: [
    RouterLink,
    DecimalPipe,
    FormsModule,
    MatTableModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    ErrorMessage,
    LoadingSpinner,
    ResultCard,
  ],
  templateUrl: './gathering-scores.html',
  styleUrl: './gathering-scores.css',
})
export class GatheringScores implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly gatheringService = inject(GatheringService);
  private readonly scoreService = inject(ScoreService);
  private readonly registrationService = inject(RegistrationService);
  private readonly shooterService = inject(ShooterService);

  protected readonly gathering = signal<Gathering | null>(null);
  protected readonly scores = signal<Score[]>([]);
  protected readonly registrations = signal<Registration[]>([]);
  protected readonly shooters = signal<UserPublicProfile[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly search = signal('');
  protected readonly divisionFilter = signal<string | null>(null);
  protected readonly classFilter = signal<string | null>(null);
  protected readonly categoryFilter = signal<number | null>(null);
  protected readonly sortKey = signal<LeaderboardSortKey>('points');
  protected readonly sortDir = signal<SortDirection>('desc');
  protected readonly sharedRow = signal<LeaderboardRow | null>(null);

  protected readonly columns = [
    'rank',
    'shooter',
    'division',
    'points',
    'alphaPercent',
    'alpha',
    'charlie',
    'delta',
    'mike',
    'noShoot',
    'share',
  ];

  protected readonly sharedCardData = computed<ShareableResultCardData | null>(() => {
    const r = this.sharedRow();
    const g = this.gathering();
    if (!r || !g) return null;
    return {
      shooterName: r.shooterName,
      matchName: g.description,
      matchType: g.matchType,
      matchDate: g.startDate,
      location: `${g.city}, ${g.state}`,
      division: r.division,
      classification: r.classification,
      powerFactor: r.powerFactor,
      rank: r.rank,
      totalCompetitors: this.rows().length,
      points: r.points,
      percentOfLeader: r.percentOfLeader,
      alphaPercent: r.alphaPercent,
      alpha: r.score.alpha,
      charlie: r.score.charlie,
      delta: r.score.delta,
      mike: r.score.mike,
      noShoot: r.score.noShoot,
    };
  });

  protected readonly divisions = computed(() =>
    Array.from(
      new Set(this.registrations().map((r) => r.division).filter((v): v is string => Boolean(v))),
    ).sort(),
  );

  protected readonly classifications = computed(() =>
    Array.from(
      new Set(
        this.registrations()
          .map((r) => r.classification)
          .filter((v): v is string => Boolean(v)),
      ),
    ).sort(),
  );

  protected readonly availableCategories = computed(() => {
    const unionMask = this.registrations().reduce((acc, r) => acc | (r.category ?? 0), 0);
    return SHOOTER_CATEGORIES.filter((c) => (unionMask & c.bit) !== 0);
  });

  protected readonly hasActiveFilters = computed(
    () =>
      Boolean(this.search().trim()) ||
      this.divisionFilter() !== null ||
      this.classFilter() !== null ||
      this.categoryFilter() !== null,
  );

  protected readonly rows = computed<LeaderboardRow[]>(() =>
    buildLeaderboard(
      this.scores(),
      this.registrations(),
      this.shooters(),
      {
        search: this.search(),
        division: this.divisionFilter(),
        classification: this.classFilter(),
        categoryBit: this.categoryFilter(),
      },
      this.sortKey(),
      this.sortDir(),
    ),
  );

  protected readonly leader = computed<LeaderboardRow | null>(
    () => this.rows().find((r) => r.rank === 1) ?? null,
  );

  protected readonly averageAlphaPercent = computed(() => {
    const list = this.rows();
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, r) => acc + r.alphaPercent, 0);
    return Math.round((sum / list.length) * 10) / 10;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    forkJoin({
      gathering: this.gatheringService.getById(id),
      scores: this.scoreService.listForGathering(id),
      registrations: this.registrationService
        .listForGathering(id)
        .pipe(catchError(() => of([]))),
      shooters: this.shooterService.list().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ gathering, scores, registrations, shooters }) => {
        if (!gathering) {
          this.error.set({ status: 404, title: 'Match not found' });
          this.loading.set(false);
          return;
        }
        this.gathering.set(gathering);
        this.scores.set(scores);
        this.registrations.set(registrations);
        this.shooters.set(shooters);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.loading.set(false);
      },
    });
  }

  protected toggleSort(key: LeaderboardSortKey): void {
    if (this.sortKey() === key) {
      this.sortDir.update((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      this.sortKey.set(key);
      this.sortDir.set(key === 'shooter' || key === 'penalties' ? 'asc' : 'desc');
    }
  }

  protected toggleShare(row: LeaderboardRow): void {
    this.sharedRow.update((curr) => (curr?.userId === row.userId ? null : row));
  }

  protected clearFilters(): void {
    this.search.set('');
    this.divisionFilter.set(null);
    this.classFilter.set(null);
    this.categoryFilter.set(null);
  }
}
