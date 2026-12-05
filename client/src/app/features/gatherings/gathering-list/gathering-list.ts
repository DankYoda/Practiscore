import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/auth/auth.service';
import { API_DATE_TIMEZONE } from '../../../core/api/api-date';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { Gathering } from '../../../models/gathering';
import { GatheringService } from '../gathering.service';
import { GatheringCalendar } from '../gathering-calendar/gathering-calendar';
import {
  CapacitySummary,
  filterGatherings,
  formatLocalDay,
  getCapacitySummary,
  getRegistrationStatus,
  isPastGathering,
  PriceFilter,
  RegistrationStatus,
  TimeframeFilter,
} from '../gathering-discovery';

type ViewMode = 'grid' | 'calendar';

@Component({
  selector: 'app-gathering-list',
  imports: [
    RouterLink,
    DatePipe,
    CurrencyPipe,
    FormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    ErrorMessage,
    LoadingSpinner,
    GatheringCalendar,
  ],
  templateUrl: './gathering-list.html',
  styleUrl: './gathering-list.css',
})
export class GatheringList implements OnInit {
  /** Match dates are UTC calendar days; see api-date.ts. */
  protected readonly dateTimezone = API_DATE_TIMEZONE;
  protected readonly todayDay = formatLocalDay(new Date());

  private readonly gatheringService = inject(GatheringService);
  protected readonly auth = inject(AuthService);

  protected readonly gatherings = signal<Gathering[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly viewMode = signal<ViewMode>('grid');
  protected readonly timeframe = signal<TimeframeFilter>('upcoming');
  protected readonly search = signal('');
  protected readonly eventTypeFilter = signal<string | null>(null);
  protected readonly matchTypeFilter = signal<string | null>(null);
  protected readonly stateFilter = signal<string | null>(null);
  protected readonly priceFilter = signal<PriceFilter>('all');
  protected readonly openRegistrationOnly = signal(false);

  protected readonly eventTypes = computed(() =>
    Array.from(new Set(this.gatherings().map((g) => g.eventType).filter(Boolean))).sort(),
  );

  protected readonly matchTypes = computed(() =>
    Array.from(new Set(this.gatherings().map((g) => g.matchType).filter(Boolean))).sort(),
  );

  protected readonly states = computed(() =>
    Array.from(new Set(this.gatherings().map((g) => g.state).filter(Boolean))).sort(),
  );

  protected readonly upcomingCount = computed(
    () => this.gatherings().filter((g) => !isPastGathering(g, this.todayDay)).length,
  );

  protected readonly pastCount = computed(
    () => this.gatherings().filter((g) => isPastGathering(g, this.todayDay)).length,
  );

  protected readonly hasActiveFilters = computed(
    () =>
      Boolean(this.search().trim()) ||
      this.eventTypeFilter() !== null ||
      this.matchTypeFilter() !== null ||
      this.stateFilter() !== null ||
      this.priceFilter() !== 'all' ||
      this.openRegistrationOnly(),
  );

  protected readonly filtered = computed(() =>
    filterGatherings(
      this.gatherings(),
      {
        search: this.search(),
        timeframe: this.timeframe(),
        eventType: this.eventTypeFilter(),
        matchType: this.matchTypeFilter(),
        state: this.stateFilter(),
        price: this.priceFilter(),
        openRegistrationOnly: this.openRegistrationOnly(),
      },
      this.todayDay,
    ),
  );

  ngOnInit(): void {
    this.gatheringService.list().subscribe({
      next: (gatherings) => {
        this.gatherings.set(gatherings);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.loading.set(false);
      },
    });
  }

  protected setTimeframe(timeframe: TimeframeFilter): void {
    this.timeframe.set(timeframe);
    if (timeframe === 'past') {
      this.openRegistrationOnly.set(false);
    }
  }

  protected toggleOpenRegistration(): void {
    const next = !this.openRegistrationOnly();
    this.openRegistrationOnly.set(next);
    if (next && this.timeframe() === 'past') {
      this.timeframe.set('upcoming');
    }
  }

  protected clearFilters(): void {
    this.search.set('');
    this.eventTypeFilter.set(null);
    this.matchTypeFilter.set(null);
    this.stateFilter.set(null);
    this.priceFilter.set('all');
    this.openRegistrationOnly.set(false);
  }

  protected registrationStatus(g: Gathering): RegistrationStatus | null {
    return getRegistrationStatus(g, this.todayDay);
  }

  protected capacitySummary(g: Gathering): CapacitySummary | null {
    return getCapacitySummary(g);
  }
}
