import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { relationId } from '../../../core/api/json-ld';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';
import { Club } from '../../../models/club';
import { ClubService } from '../../clubs/club.service';
import { publicShooterName } from '../../shooters/shooter-display';
import { UserProfileService } from '../user-profile.service';

@Component({
  selector: 'app-profile-details',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatSlideToggleModule,
    ErrorMessage,
  ],
  templateUrl: './profile-details.html',
  styleUrl: './profile-details.css',
})
export class ProfileDetails implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly userProfileService = inject(UserProfileService);
  private readonly clubService = inject(ClubService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly clubs = signal<Club[]>([]);

  protected readonly savingDetails = signal(false);
  protected readonly detailsError = signal<ApiError | null>(null);

  protected readonly savingPrivacy = signal(false);
  protected readonly privacyError = signal<ApiError | null>(null);

  protected readonly savingEmail = signal(false);
  protected readonly emailError = signal<ApiError | null>(null);
  protected readonly resendingVerify = signal(false);
  protected readonly verifySent = signal(false);
  protected readonly verifyError = signal<ApiError | null>(null);

  protected readonly savingPassword = signal(false);
  protected readonly passwordError = signal<ApiError | null>(null);

  protected readonly detailsForm = this.fb.group({
    firstName: this.fb.nonNullable.control('', Validators.required),
    lastName: this.fb.nonNullable.control('', Validators.required),
    homeClubId: this.fb.control<string | null>(null),
    titles: this.fb.nonNullable.control(''),
    guns: this.fb.nonNullable.control(''),
    optics: this.fb.nonNullable.control(''),
    ammo: this.fb.nonNullable.control(''),
    instagramHandle: this.fb.nonNullable.control(''),
    bio: this.fb.nonNullable.control(''),
  });

  protected readonly privacyForm = this.fb.nonNullable.group({
    displayAlias: ['', Validators.maxLength(80)],
    useAliasPublicly: [false],
    hideGearPublicly: [false],
  });

  protected readonly emailForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected readonly passwordForm = this.fb.nonNullable.group({
    oldPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(14)]],
  });

  ngOnInit(): void {
    this.clubService
      .list()
      .pipe(catchError(() => of([])))
      .subscribe((clubs) => {
        this.clubs.set([...clubs].sort((a, b) => a.name.localeCompare(b.name)));
      });

    const user = this.auth.currentUser();
    if (!user) {
      return;
    }
    this.detailsForm.setValue({
      firstName: user.firstName,
      lastName: user.lastName,
      homeClubId: relationId(user.homeClub),
      titles: user.titles,
      guns: user.guns,
      optics: user.optics,
      ammo: user.ammo,
      instagramHandle: user.instagramHandle,
      bio: user.bio,
    });
    this.privacyForm.setValue({
      displayAlias: user.displayAlias ?? '',
      useAliasPublicly: user.useAliasPublicly ?? false,
      hideGearPublicly: user.hideGearPublicly ?? false,
    });
    this.emailForm.setValue({ email: user.email });
  }

  saveDetails(): void {
    const userId = this.auth.currentUser()?.id;
    if (this.detailsForm.invalid || !userId) {
      return;
    }
    this.savingDetails.set(true);
    this.detailsError.set(null);
    const { homeClubId, ...fields } = this.detailsForm.getRawValue();
    this.userProfileService
      .patch(userId, {
        ...fields,
        homeClub: homeClubId ? `/club/${homeClubId}` : null,
      })
      .subscribe({
        next: () => {
          this.auth.refreshSession().subscribe();
          this.savingDetails.set(false);
          this.snackBar.open('Profile updated', 'Dismiss', { duration: 3000 });
        },
        error: (err) => {
          this.detailsError.set(toApiError(err));
          this.savingDetails.set(false);
        },
      });
  }

  protected previewPublicName(): string {
    const user = this.auth.currentUser();
    const { firstName, lastName } = this.detailsForm.getRawValue();
    const { displayAlias, useAliasPublicly } = this.privacyForm.getRawValue();
    return publicShooterName({
      firstName,
      lastName,
      username: user?.username ?? 'shooter',
      displayAlias: displayAlias.trim() || null,
      useAliasPublicly,
    });
  }

  savePrivacy(): void {
    const userId = this.auth.currentUser()?.id;
    if (this.privacyForm.invalid || !userId) {
      return;
    }
    this.savingPrivacy.set(true);
    this.privacyError.set(null);
    const { displayAlias, useAliasPublicly, hideGearPublicly } = this.privacyForm.getRawValue();
    this.userProfileService
      .patch(userId, {
        displayAlias: displayAlias.trim() || null,
        useAliasPublicly,
        hideGearPublicly,
      })
      .subscribe({
        next: () => {
          this.auth.refreshSession().subscribe();
          this.savingPrivacy.set(false);
          this.snackBar.open('Privacy settings updated', 'Dismiss', { duration: 3000 });
        },
        error: (err) => {
          this.privacyError.set(toApiError(err));
          this.savingPrivacy.set(false);
        },
      });
  }

  saveEmail(): void {
    const userId = this.auth.currentUser()?.id;
    if (this.emailForm.invalid || !userId) {
      return;
    }
    this.savingEmail.set(true);
    this.emailError.set(null);
    this.verifySent.set(false);
    this.userProfileService.changeEmail(userId, this.emailForm.getRawValue()).subscribe({
      next: () => {
        this.auth.refreshSession().subscribe();
        this.savingEmail.set(false);
        this.snackBar.open('Email updated. Check your inbox to verify it.', 'Dismiss', {
          duration: 4000,
        });
      },
      error: (err) => {
        this.emailError.set(toApiError(err));
        this.savingEmail.set(false);
      },
    });
  }

  resendVerification(): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId || this.resendingVerify()) {
      return;
    }
    this.resendingVerify.set(true);
    this.verifyError.set(null);
    this.auth.resendVerificationEmail(userId).subscribe({
      next: () => {
        this.verifySent.set(true);
        this.resendingVerify.set(false);
        this.snackBar.open('Verification email sent', 'Dismiss', { duration: 3500 });
      },
      error: (err) => {
        this.verifyError.set(toApiError(err));
        this.resendingVerify.set(false);
      },
    });
  }

  savePassword(): void {
    const userId = this.auth.currentUser()?.id;
    if (this.passwordForm.invalid || !userId) {
      return;
    }
    this.savingPassword.set(true);
    this.passwordError.set(null);
    this.userProfileService.changePassword(userId, this.passwordForm.getRawValue()).subscribe({
      next: () => {
        this.savingPassword.set(false);
        this.passwordForm.reset({ oldPassword: '', newPassword: '' });
        this.snackBar.open('Password updated', 'Dismiss', { duration: 3000 });
      },
      error: (err) => {
        this.passwordError.set(toApiError(err));
        this.savingPassword.set(false);
      },
    });
  }
}
