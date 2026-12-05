import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { relationId } from '../../../core/api/json-ld';
import { Club } from '../../../models/club';
import { UserPublicProfile } from '../../../models/user';
import { ClubService } from '../../clubs/club.service';
import { ShooterService } from '../shooter.service';

@Component({
  selector: 'app-shooter-profile',
  imports: [RouterLink, MatCardModule, MatIconModule, ErrorMessage, LoadingSpinner],
  templateUrl: './shooter-profile.html',
  styleUrl: './shooter-profile.css',
})
export class ShooterProfile implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly shooterService = inject(ShooterService);
  private readonly clubService = inject(ClubService);

  protected readonly profile = signal<UserPublicProfile | null>(null);
  protected readonly clubs = signal<Club[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly homeClubName = computed(() => {
    const hc = this.profile()?.homeClub;
    if (!hc) return null;
    if (typeof hc !== 'string' && hc.name) {
      return hc.name;
    }
    const id = relationId(hc);
    if (!id) return null;
    return this.clubs().find((c) => c.id === id)?.name ?? id;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    forkJoin({
      profile: this.shooterService.get(id),
      clubs: this.clubService.list().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ profile, clubs }) => {
        this.profile.set(profile);
        this.clubs.set(clubs);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.loading.set(false);
      },
    });
  }

  relationId = relationId;
}
