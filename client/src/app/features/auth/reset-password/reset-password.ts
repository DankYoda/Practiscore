import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';

/** Same minimum as the API's PasswordResetInput. */
export const MIN_PASSWORD_LENGTH = 14;

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const { newPassword, confirmPassword } = group.value as {
    newPassword: string;
    confirmPassword: string;
  };
  return confirmPassword && newPassword !== confirmPassword ? { mismatch: true } : null;
}

/**
 * Opened from the link in a password-reset email:
 * /reset-password?userId=…&token=…
 */
@Component({
  selector: 'app-reset-password',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    ErrorMessage,
  ],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.css',
})
export class ResetPassword {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly minLength = MIN_PASSWORD_LENGTH;
  protected readonly userId = this.params.get('userId');
  protected readonly token = this.params.get('token');

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  /** The link is expired, already used, or otherwise rejected by the API. */
  protected readonly linkInvalid = signal(!this.userId || !this.token);
  protected readonly done = signal(false);

  protected readonly form = this.fb.nonNullable.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  submit(): void {
    if (this.form.invalid || !this.userId || !this.token) {
      return;
    }
    this.submitting.set(true);
    this.error.set(null);

    this.auth
      .resetPassword(this.userId, this.token, this.form.getRawValue().newPassword)
      .subscribe({
        next: () => {
          this.done.set(true);
          this.submitting.set(false);
          // A reset signs out every existing session, including this browser's.
          this.auth.refreshSession().subscribe();
        },
        error: (err) => {
          const apiError = toApiError(err);
          if (apiError.status === 400 || apiError.status === 401 || apiError.status === 404) {
            this.linkInvalid.set(true);
          } else {
            this.error.set(apiError);
          }
          this.submitting.set(false);
        },
      });
  }
}
