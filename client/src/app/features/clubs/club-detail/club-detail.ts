import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { API_DATE_TIMEZONE } from '../../../core/api/api-date';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { hasCoords } from '../../../core/geo/geo';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { Club } from '../../../models/club';
import { Gathering } from '../../../models/gathering';
import { ClubService } from '../club.service';
import { ClubSeasonStandings } from '../club-season-standings/club-season-standings';
import { GatheringService } from '../../gatherings/gathering.service';
import {
  formatLocalDay,
  getRegistrationStatus,
  isPastGathering,
  RegistrationStatus,
} from '../../gatherings/gathering-discovery';

@Component({
  selector: 'app-club-detail',
  imports: [
    RouterLink,
    DatePipe,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    ErrorMessage,
    LoadingSpinner,
    ClubSeasonStandings,
  ],
  templateUrl: './club-detail.html',
  styleUrl: './club-detail.css',
})
export class ClubDetail implements OnInit {
  /** Match dates are UTC calendar days; see api-date.ts. */
  protected readonly dateTimezone = API_DATE_TIMEZONE;
  protected readonly todayDay = formatLocalDay(new Date());

  private readonly route = inject(ActivatedRoute);
  private readonly clubService = inject(ClubService);
  private readonly gatheringService = inject(GatheringService);
  protected readonly auth = inject(AuthService);

  protected readonly club = signal<Club | null>(null);
  protected readonly gatherings = signal<Gathering[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly togglingFollow = signal(false);

  protected readonly directionsUrl = computed<string | null>(() => {
    const c = this.club();
    if (!c) return null;
    if (hasCoords(c)) {
      return `https://www.google.com/maps/dir/?api=1&destination=${c.latitude},${c.longitude}`;
    }
    if (c.address?.trim()) {
      return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.address)}`;
    }
    return null;
  });

  protected readonly ruleItems = computed(() => {
    const rules = this.club()?.rangeRules;
    if (!rules) return [];
    return rules
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  });

  protected readonly upcomingGatherings = computed(() =>
    this.gatherings()
      .filter((g) => !isPastGathering(g, this.todayDay))
      .sort((a, b) => a.startDate.localeCompare(b.startDate)),
  );

  protected readonly pastGatherings = computed(() =>
    this.gatherings()
      .filter((g) => isPastGathering(g, this.todayDay))
      .sort((a, b) => b.startDate.localeCompare(a.startDate)),
  );

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    forkJoin({
      club: this.clubService.get(id),
      gatherings: this.gatheringService.list(),
    }).subscribe({
      next: ({ club, gatherings }) => {
        this.club.set(club);
        this.gatherings.set(gatherings.filter((g) => this.gatheringService.clubIdOf(g) === id));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.loading.set(false);
      },
    });
  }

  protected registrationStatus(g: Gathering): RegistrationStatus | null {
    return getRegistrationStatus(g, this.todayDay);
  }

  protected toggleFollow(): void {
    const club = this.club();
    if (!club || this.togglingFollow()) {
      return;
    }
    this.togglingFollow.set(true);
    const req = this.auth.followsClub(club.id)
      ? this.auth.unfollowClub(club.id)
      : this.auth.followClub(club);
    req.subscribe({
      next: () => this.togglingFollow.set(false),
      error: (err) => {
        this.error.set(toApiError(err));
        this.togglingFollow.set(false);
      },
    });
  }
}
