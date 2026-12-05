import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { Club } from '../../../models/club';
import { ClubService } from '../club.service';

@Component({
  selector: 'app-club-list',
  imports: [RouterLink, MatButtonModule, MatCardModule, MatIconModule, ErrorMessage, LoadingSpinner],
  templateUrl: './club-list.html',
  styleUrl: './club-list.css',
})
export class ClubList implements OnInit {
  private readonly clubService = inject(ClubService);
  protected readonly auth = inject(AuthService);

  protected readonly clubs = signal<Club[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly followingOnly = signal(false);
  protected readonly busyClubId = signal<string | null>(null);

  protected readonly followedCount = computed(
    () => this.clubs().filter((c) => this.auth.followsClub(c.id)).length,
  );

  protected readonly visibleClubs = computed(() =>
    this.followingOnly() ? this.clubs().filter((c) => this.auth.followsClub(c.id)) : this.clubs(),
  );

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
