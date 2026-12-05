import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { LoadingSpinner } from '../../../core/ui/loading-spinner/loading-spinner';
import { ClubService } from '../club.service';

@Component({
  selector: 'app-club-edit',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    ErrorMessage,
    LoadingSpinner,
  ],
  templateUrl: './club-edit.html',
  styleUrl: './club-edit.css',
})
export class ClubEdit implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly clubService = inject(ClubService);
  private readonly fb = inject(FormBuilder);

  protected clubId = '';
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', Validators.required),
    email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
    address: this.fb.nonNullable.control('', Validators.required),
    socials: this.fb.nonNullable.control(''),
    website: this.fb.nonNullable.control(''),
    contactName: this.fb.nonNullable.control(''),
    phone: this.fb.nonNullable.control(''),
    directions: this.fb.nonNullable.control(''),
    rangeRules: this.fb.nonNullable.control(''),
    latitude: this.fb.control<number | null>(null, [Validators.min(-90), Validators.max(90)]),
    longitude: this.fb.control<number | null>(null, [Validators.min(-180), Validators.max(180)]),
  });

  ngOnInit(): void {
    this.clubId = this.route.snapshot.paramMap.get('id')!;
    this.clubService.get(this.clubId).subscribe({
      next: (club) => {
        this.form.setValue({
          name: club.name,
          email: club.email,
          address: club.address,
          socials: club.socials,
          website: club.website,
          contactName: club.contactName ?? '',
          phone: club.phone ?? '',
          directions: club.directions ?? '',
          rangeRules: club.rangeRules ?? '',
          latitude: club.latitude ?? null,
          longitude: club.longitude ?? null,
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
    if (this.form.invalid) {
      return;
    }
    this.saving.set(true);
    const raw = this.form.getRawValue();
    this.clubService
      .patch(this.clubId, {
        ...raw,
        contactName: raw.contactName.trim() || null,
        phone: raw.phone.trim() || null,
        directions: raw.directions.trim() || null,
        rangeRules: raw.rangeRules.trim() || null,
        latitude: raw.latitude !== null && raw.latitude !== undefined ? Number(raw.latitude) : null,
        longitude:
          raw.longitude !== null && raw.longitude !== undefined ? Number(raw.longitude) : null,
      })
      .subscribe({
      next: () => this.router.navigate(['/clubs', this.clubId]),
      error: (err) => {
        this.error.set(toApiError(err));
        this.saving.set(false);
      },
    });
  }
}
