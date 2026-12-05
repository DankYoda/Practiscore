import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/auth/auth.service';
import { API_DATE_TIMEZONE } from '../../../core/api/api-date';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { relationId } from '../../../core/api/json-ld';
import { Club } from '../../../models/club';
import { Gathering } from '../../../models/gathering';
import { Score } from '../../../models/score';
import { UserPublicProfile } from '../../../models/user';
import { Video } from '../../../models/video';
import { ClubService } from '../../clubs/club.service';
import { GatheringService } from '../../gatherings/gathering.service';
import { VideoService } from '../../profile/video.service';
import { computeAlphaPercent } from '../../scores/leaderboard';
import { ScoreService } from '../../scores/score.service';
import { ClassificationCard } from '../classification-card/classification-card';
import { publicShooterInitials, publicShooterName } from '../shooter-display';
import { ShooterService } from '../shooter.service';
import { ParsedVideo, parseVideoUrl } from '../video-embed';

export interface ShooterMatchResult {
  gathering: Gathering;
  scores: Score[];
  alphaPercent: number;
}

export interface VideoCardItem {
  video: Video;
  parsed: ParsedVideo;
}

@Component({
  selector: 'app-shooter-profile',
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    ErrorMessage,
    LoadingSpinner,
    ClassificationCard,
  ],
  templateUrl: './shooter-profile.html',
  styleUrl: './shooter-profile.css',
})
export class ShooterProfile implements OnInit {
  protected readonly dateTimezone = API_DATE_TIMEZONE;
  protected readonly publicName = publicShooterName;
  protected readonly publicInitials = publicShooterInitials;

  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly shooterService = inject(ShooterService);
  private readonly clubService = inject(ClubService);
  private readonly gatheringService = inject(GatheringService);
  private readonly scoreService = inject(ScoreService);
  private readonly videoService = inject(VideoService);
  protected readonly auth = inject(AuthService);

  protected readonly profile = signal<UserPublicProfile | null>(null);
  protected readonly clubs = signal<Club[]>([]);
  protected readonly matchHistory = signal<ShooterMatchResult[]>([]);
  protected readonly videos = signal<Video[]>([]);
  protected readonly playingVideoId = signal<string | null>(null);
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

  protected readonly videoCards = computed<VideoCardItem[]>(() =>
    this.videos().map((video) => ({ video, parsed: parseVideoUrl(video.url) })),
  );

  protected readonly overallAlphaPercent = computed(() => {
    const allScores = this.matchHistory().flatMap((m) => m.scores);
    if (allScores.length === 0) return null;
    const totals = allScores.reduce(
      (acc, s) => ({
        alpha: acc.alpha + s.alpha,
        shots: acc.shots + s.alpha + s.charlie + s.delta + s.mike,
      }),
      { alpha: 0, shots: 0 },
    );
    return totals.shots > 0 ? Math.round((totals.alpha / totals.shots) * 1000) / 10 : 0;
  });

  private readonly trustedEmbedCache = new Map<string, SafeResourceUrl>();

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    const videos$ = this.auth.isAuthenticated()
      ? this.videoService.list(id).pipe(catchError(() => of([])))
      : of([]);

    forkJoin({
      profile: this.shooterService.get(id),
      clubs: this.clubService.list().pipe(catchError(() => of([]))),
      videos: videos$,
      gatherings: this.gatheringService.list().pipe(catchError(() => of([]))),
    })
      .pipe(
        switchMap(({ profile, clubs, videos, gatherings }) => {
          this.profile.set(profile);
          this.clubs.set(clubs);
          this.videos.set(videos);

          if (gatherings.length === 0) {
            return of([] as ShooterMatchResult[]);
          }

          return forkJoin(
            gatherings.map((gathering) =>
              this.scoreService.listForUserAtGathering(gathering.id, id).pipe(
                catchError(() => of([] as Score[])),
                map((scores): ShooterMatchResult | null => {
                  if (scores.length === 0) return null;
                  const totals = scores.reduce(
                    (acc, s) => ({
                      ...acc,
                      alpha: acc.alpha + s.alpha,
                      charlie: acc.charlie + s.charlie,
                      delta: acc.delta + s.delta,
                      mike: acc.mike + s.mike,
                    }),
                    { id: '', alpha: 0, charlie: 0, delta: 0, mike: 0, noShoot: 0, user: '', gathering: '' },
                  );
                  return {
                    gathering,
                    scores,
                    alphaPercent: computeAlphaPercent(totals),
                  };
                }),
              ),
            ),
          ).pipe(
            map((results) =>
              results
                .filter((r): r is ShooterMatchResult => r !== null)
                .sort((a, b) => b.gathering.startDate.localeCompare(a.gathering.startDate)),
            ),
          );
        }),
      )
      .subscribe({
        next: (history) => {
          this.matchHistory.set(history);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(toApiError(err));
          this.loading.set(false);
        },
      });
  }

  protected playVideo(videoId: string): void {
    this.playingVideoId.set(videoId);
  }

  protected trustedEmbedUrl(embedUrl: string): SafeResourceUrl {
    let safe = this.trustedEmbedCache.get(embedUrl);
    if (!safe) {
      safe = this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl);
      this.trustedEmbedCache.set(embedUrl, safe);
    }
    return safe;
  }

  relationId = relationId;
}
