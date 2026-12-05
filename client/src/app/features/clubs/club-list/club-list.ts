import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError, toApiError } from '../../../core/api/http-error';
import {
  formatDistance,
  GeoPoint,
  hasCoords,
  haversineMiles,
  requestUserLocation,
} from '../../../core/geo/geo';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { LocationMap, MapPin } from '../../../core/ui/location-map/location-map';
import { Club } from '../../../models/club';
import { ClubService } from '../club.service';

type ClubViewMode = 'list' | 'map';

@Component({
  selector: 'app-club-list',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    ErrorMessage,
    LoadingSpinner,
    LocationMap,
  ],
  templateUrl: './club-list.html',
  styleUrl: './club-list.css',
})
export class ClubList implements OnInit {
  private readonly clubService = inject(ClubService);
  protected readonly auth = inject(AuthService);

  protected readonly clubs = signal<Club[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly viewMode = signal<ClubViewMode>('list');
  protected readonly followingOnly = signal(false);
  protected readonly busyClubId = signal<string | null>(null);

  protected readonly userLocation = signal<GeoPoint | null>(null);
  protected readonly locating = signal(false);
  protected readonly locationError = signal<string | null>(null);

  protected readonly followedCount = computed(
    () => this.clubs().filter((c) => this.auth.followsClub(c.id)).length,
  );

  protected readonly visibleClubs = computed(() => {
    const base = this.followingOnly()
      ? this.clubs().filter((c) => this.auth.followsClub(c.id))
      : [...this.clubs()];

    const origin = this.userLocation();
    if (!origin) {
      return base;
    }

    return base.sort((a, b) => {
      const da = hasCoords(a) ? haversineMiles(origin, a) : Number.POSITIVE_INFINITY;
      const db = hasCoords(b) ? haversineMiles(origin, b) : Number.POSITIVE_INFINITY;
      return da - db || a.name.localeCompare(b.name);
    });
  });

  protected readonly mapPins = computed<MapPin[]>(() => {
    const origin = this.userLocation();
    return this.visibleClubs()
      .filter((c): c is Club & GeoPoint => hasCoords(c))
      .map((c) => ({
        id: c.id,
        title: c.name,
        subtitle: c.address,
        badge: this.auth.followsClub(c.id) ? 'Following' : null,
        badgeTone: this.auth.followsClub(c.id) ? 'green' : 'accent',
        latitude: c.latitude,
        longitude: c.longitude,
        route: ['/clubs', c.id],
        distanceMiles: origin ? haversineMiles(origin, c) : null,
      }));
  });

  ngOnInit(): void {
    this.clubService.list().subscribe({
      next: (clubs) => {
        this.clubs.set(clubs);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.loading.set(false);
      },
    });
  }

  protected async toggleNearMe(): Promise<void> {
    if (this.userLocation()) {
      this.userLocation.set(null);
      this.locationError.set(null);
      return;
    }
    this.locating.set(true);
    this.locationError.set(null);
    try {
      this.userLocation.set(await requestUserLocation());
    } catch (err) {
      this.locationError.set(err instanceof Error ? err.message : 'Unable to determine location.');
    } finally {
      this.locating.set(false);
    }
  }

  protected distanceLabel(club: Club): string | null {
    const origin = this.userLocation();
    if (!origin || !hasCoords(club)) {
      return null;
    }
    return formatDistance(haversineMiles(origin, club));
  }

  protected toggleFollow(club: Club, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.busyClubId()) {
      return;
    }
    this.busyClubId.set(club.id);
    const req = this.auth.followsClub(club.id)
      ? this.auth.unfollowClub(club.id)
      : this.auth.followClub(club);
    req.subscribe({
      next: () => this.busyClubId.set(null),
      error: (err) => {
        this.error.set(toApiError(err));
        this.busyClubId.set(null);
      },
    });
  }
}
