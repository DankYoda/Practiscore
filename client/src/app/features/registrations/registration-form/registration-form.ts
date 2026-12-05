import { ClassificationLabelPipe } from '../../../core/reference/classification';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { Gathering } from '../../../models/gathering';
import { MatchType } from '../../../models/match-reference';
import { Registration } from '../../../models/registration';
import { ShooterClassification } from '../../../models/user';
import { buildSquadGroups } from '../../gatherings/gathering-discovery';
import { GatheringService } from '../../gatherings/gathering.service';
import { MatchReferenceService } from '../../gatherings/match-reference.service';
import { findMatchingClassification } from '../../shooters/classification-card.helpers';
import { RegistrationService } from '../registration.service';

@Component({
  selector: 'app-registration-form',
  imports: [
    ClassificationLabelPipe,
    RouterLink,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    ErrorMessage,
    LoadingSpinner,
  ],
  templateUrl: './registration-form.html',
  styleUrl: './registration-form.css',
})
export class RegistrationForm implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly gatheringService = inject(GatheringService);
  private readonly matchReferenceService = inject(MatchReferenceService);
  private readonly registrationService = inject(RegistrationService);
  private readonly fb = inject(FormBuilder);

  protected readonly gathering = signal<Gathering | null>(null);
  protected readonly matchType = signal<MatchType | null>(null);
  protected readonly existingRegistrations = signal<Registration[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly squadOptions = computed(() => {
    const g = this.gathering();
    return g
      ? buildSquadGroups(g, this.existingRegistrations()).filter((s) => s.squadNumber !== null)
      : [];
  });

  protected readonly savedClassifications = computed<ShooterClassification[]>(() => {
    const g = this.gathering();
    const all = this.auth.currentUser()?.classifications ?? [];
    if (!g || all.length === 0) {
      return [];
    }
    const typeKey = g.matchType.trim().toLowerCase();
    return all.filter((entry) => entry.matchType.trim().toLowerCase() === typeKey);
  });

  protected readonly form = this.fb.group({
    division: this.fb.nonNullable.control('', Validators.required),
    classification: this.fb.nonNullable.control('', Validators.required),
    powerFactor: this.fb.nonNullable.control('MINOR', Validators.required),
    memberNumber: this.fb.nonNullable.control('', Validators.required),
    category: this.fb.nonNullable.control(0),
    squad: this.fb.control<number | null>(null),
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    forkJoin({
      gathering: this.gatheringService.getById(id),
      matchTypes: this.matchReferenceService.listMatchTypes(),
      registrations: this.registrationService
        .listForGathering(id)
        .pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ gathering, matchTypes, registrations }) => {
        if (!gathering) {
          this.error.set({ status: 404, title: 'Match not found' });
          this.loading.set(false);
          return;
        }
        this.gathering.set(gathering);
        this.existingRegistrations.set(registrations);
        this.matchType.set(matchTypes.find((mt) => mt.name === gathering.matchType) ?? null);
        const firstSaved = this.savedClassifications()[0];
        if (firstSaved) {
          this.applyClassification(firstSaved);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.loading.set(false);
      },
    });
  }

  protected applyClassification(entry: ShooterClassification): void {
    this.form.patchValue({
      division: entry.division,
      classification: entry.classification,
      ...(entry.powerFactor ? { powerFactor: entry.powerFactor } : {}),
      ...(entry.memberNumber ? { memberNumber: entry.memberNumber } : {}),
    });
  }

  protected onDivisionChange(division: string): void {
    const g = this.gathering();
    if (!g) return;
    const match = findMatchingClassification(
      this.auth.currentUser()?.classifications,
      g.matchType,
      division,
    );
    if (match) {
      this.applyClassification(match);
    }
  }

  submit(): void {
    const gathering = this.gathering();
    if (this.form.invalid || !gathering) {
      return;
    }
    this.saving.set(true);
    this.registrationService.create(gathering.id, this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['/matches', gathering.id]),
      error: (err) => {
        this.error.set(toApiError(err));
        this.saving.set(false);
      },
    });
  }
}
