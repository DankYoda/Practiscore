import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { fromApiDate, toApiDate } from '../../../core/api/api-date';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { MatchType } from '../../../models/match-reference';
import { GatheringService } from '../gathering.service';
import { MatchReferenceService } from '../match-reference.service';

@Component({
  selector: 'app-gathering-form',
  imports: [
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
  templateUrl: './gathering-form.html',
  styleUrl: './gathering-form.css',
})
export class GatheringForm implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly gatheringService = inject(GatheringService);
  private readonly matchReferenceService = inject(MatchReferenceService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  protected editingId: string | null = null;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly matchTypes = signal<MatchType[]>([]);

  protected readonly matchLevels = ['Level I', 'Level II', 'Level III'];

  protected readonly form = this.fb.group({
    description: this.fb.nonNullable.control('', Validators.required),
    address: this.fb.nonNullable.control('', Validators.required),
    city: this.fb.nonNullable.control('', Validators.required),
    state: this.fb.nonNullable.control('', Validators.required),
    country: this.fb.nonNullable.control('', Validators.required),
    latitude: this.fb.control<number | null>(null, [Validators.min(-90), Validators.max(90)]),
    longitude: this.fb.control<number | null>(null, [Validators.min(-180), Validators.max(180)]),
    openDate: this.fb.nonNullable.control('', Validators.required),
    closeDate: this.fb.nonNullable.control('', Validators.required),
    startDate: this.fb.nonNullable.control('', Validators.required),
    endDate: this.fb.nonNullable.control('', Validators.required),
    price: this.fb.nonNullable.control(0, Validators.min(0)),
    capacity: this.fb.control<number | null>(null, Validators.min(1)),
    squadCount: this.fb.control<number | null>(null, Validators.min(1)),
    squadCapacity: this.fb.control<number | null>(null, Validators.min(1)),
    roundCount: this.fb.control<number | null>(null, Validators.min(0)),
    matchLevel: this.fb.nonNullable.control(''),
    checkInTime: this.fb.nonNullable.control(''),
    matchBookUrl: this.fb.nonNullable.control(''),
    gearList: this.fb.nonNullable.control(''),
    rangeRules: this.fb.nonNullable.control(''),
    stageBriefings: this.fb.nonNullable.control(''),
    waiver: this.fb.nonNullable.control(''),
    eventType: this.fb.nonNullable.control('', Validators.required),
    matchType: this.fb.nonNullable.control('', Validators.required),
  });

  ngOnInit(): void {
    this.editingId = this.route.snapshot.paramMap.get('id');

    this.matchReferenceService.listMatchTypes().subscribe((types) => this.matchTypes.set(types));

    if (!this.editingId) {
      this.loading.set(false);
      return;
    }

    this.gatheringService.getById(this.editingId).subscribe({
      next: (gathering) => {
        if (!gathering) {
          this.error.set({ status: 404, title: 'Match not found' });
          this.loading.set(false);
          return;
        }
        this.form.setValue({
          description: gathering.description,
          address: gathering.address,
          city: gathering.city,
          state: gathering.state,
          country: gathering.country,
          latitude: gathering.latitude ?? null,
          longitude: gathering.longitude ?? null,
          openDate: fromApiDate(gathering.openDate),
          closeDate: fromApiDate(gathering.closeDate),
          startDate: fromApiDate(gathering.startDate),
          endDate: fromApiDate(gathering.endDate),
          price: gathering.price ?? 0,
          capacity: gathering.capacity ?? null,
          squadCount: gathering.squadCount ?? null,
          squadCapacity: gathering.squadCapacity ?? null,
          roundCount: gathering.roundCount ?? null,
          matchLevel: gathering.matchLevel ?? '',
          checkInTime: gathering.checkInTime ?? '',
          matchBookUrl: gathering.matchBookUrl ?? '',
          gearList: gathering.gearList ?? '',
          rangeRules: gathering.rangeRules ?? '',
          stageBriefings: gathering.stageBriefings ?? '',
          waiver: gathering.waiver,
          eventType: gathering.eventType,
          matchType: gathering.matchType,
        });
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(toApiError(err));
        this.loading.set(false);
      },
    });
  }

  save(): void {
    const clubId = this.auth.managedClubId();
    if (this.form.invalid || !clubId) {
      return;
    }
    this.saving.set(true);
    const form = this.form.getRawValue();
    const value = {
      ...form,
      openDate: toApiDate(form.openDate),
      closeDate: toApiDate(form.closeDate),
      startDate: toApiDate(form.startDate),
      endDate: toApiDate(form.endDate),
      latitude: form.latitude !== null && form.latitude !== undefined ? Number(form.latitude) : null,
      longitude:
        form.longitude !== null && form.longitude !== undefined ? Number(form.longitude) : null,
      price: Number(form.price ?? 0),
      capacity: form.capacity ? Number(form.capacity) : null,
      squadCount: form.squadCount ? Number(form.squadCount) : null,
      squadCapacity: form.squadCapacity ? Number(form.squadCapacity) : null,
      roundCount: form.roundCount !== null && form.roundCount !== undefined ? Number(form.roundCount) : null,
      matchLevel: form.matchLevel.trim() || null,
      checkInTime: form.checkInTime.trim() || null,
      matchBookUrl: form.matchBookUrl.trim() || null,
      gearList: form.gearList.trim() || null,
      rangeRules: form.rangeRules.trim() || null,
      stageBriefings: form.stageBriefings.trim() || null,
    };
    const request = this.editingId
      ? this.gatheringService.patch(clubId, this.editingId, value)
      : this.gatheringService.create(clubId, value);

    request.subscribe({
      next: (gathering) => this.router.navigate(['/matches', gathering.id]),
      error: (err) => {
        this.error.set(toApiError(err));
        this.saving.set(false);
      },
    });
  }
}
