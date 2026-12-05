import { ClassificationLabelPipe } from '../../../core/reference/classification';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { MatchType } from '../../../models/match-reference';
import { ShooterClassification } from '../../../models/user';
import { MatchReferenceService } from '../../gatherings/match-reference.service';
import { ClassificationCard } from '../../shooters/classification-card/classification-card';
import {
  removeClassification,
  upsertClassification,
} from '../../shooters/classification-card.helpers';
import { UserProfileService } from '../user-profile.service';

@Component({
  selector: 'app-my-classifications',
  imports: [
    ClassificationLabelPipe,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    ErrorMessage,
    ClassificationCard,
  ],
  templateUrl: './my-classifications.html',
  styleUrl: './my-classifications.css',
})
export class MyClassifications implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly userProfileService = inject(UserProfileService);
  private readonly matchReferenceService = inject(MatchReferenceService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly matchTypes = signal<MatchType[]>([]);
  protected readonly selectedMatchTypeName = signal('');
  protected readonly entries = signal<ShooterClassification[]>([]);
  protected readonly saving = signal(false);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly activeMatchType = computed(
    () => this.matchTypes().find((mt) => mt.name === this.selectedMatchTypeName()) ?? null,
  );

  protected readonly form = this.fb.group({
    matchType: this.fb.nonNullable.control('', Validators.required),
    division: this.fb.nonNullable.control('', Validators.required),
    classification: this.fb.nonNullable.control('', Validators.required),
    powerFactor: this.fb.control<'MAJOR' | 'MINOR' | null>(null),
    memberNumber: this.fb.nonNullable.control('', Validators.maxLength(40)),
  });

  ngOnInit(): void {
    const user = this.auth.currentUser();
    this.entries.set([...(user?.classifications ?? [])]);

    this.matchReferenceService
      .listMatchTypes()
      .pipe(catchError(() => of([])))
      .subscribe((types) => {
        const sorted = [...types].sort((a, b) => a.name.localeCompare(b.name));
        this.matchTypes.set(sorted);
        if (sorted.length > 0 && !this.selectedMatchTypeName()) {
          this.onMatchTypeChange(sorted[0].name);
        }
      });
  }

  protected onMatchTypeChange(name: string): void {
    this.selectedMatchTypeName.set(name);
    this.form.patchValue({ matchType: name, division: '', classification: '' });
  }

  saveEntry(): void {
    const userId = this.auth.currentUser()?.id;
    if (this.form.invalid || !userId) {
      return;
    }
    const raw = this.form.getRawValue();
    const next = upsertClassification(this.entries(), {
      matchType: raw.matchType,
      division: raw.division,
      classification: raw.classification,
      ...(raw.memberNumber.trim() ? { memberNumber: raw.memberNumber.trim() } : {}),
      ...(raw.powerFactor ? { powerFactor: raw.powerFactor } : {}),
    });

    this.persist(userId, next, 'Classification saved to card', () => {
      this.form.patchValue({ division: '', classification: '' });
    });
  }

  removeEntry(entry: ShooterClassification): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId || this.saving()) {
      return;
    }
    const next = removeClassification(this.entries(), entry);
    this.persist(userId, next, `Removed ${entry.matchType} ${entry.division}`);
  }

  private persist(
    userId: string,
    classifications: ShooterClassification[],
    message: string,
    onDone?: () => void,
  ): void {
    this.saving.set(true);
    this.error.set(null);
    this.userProfileService.patch(userId, { classifications }).subscribe({
      next: () => {
        this.entries.set(classifications);
        this.auth.refreshSession().subscribe();
        this.saving.set(false);
        onDone?.();
        this.snackBar.open(message, 'Dismiss', { duration: 3000 });
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.saving.set(false);
      },
    });
  }
}
