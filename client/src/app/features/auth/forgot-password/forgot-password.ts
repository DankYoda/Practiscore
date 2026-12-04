import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';

@Component({
  selector: 'app-forgot-password',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    ErrorMessage,
  ],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
})
export class ForgotPassword {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  /** The address a link was requested for; set once the request succeeds. */
  protected readonly sentTo = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  submit(): void {
    if (this.form.invalid) {
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    const email = this.form.getRawValue().email.trim();

    this.auth.requestPasswordReset(email).subscribe({
      next: () => {
        this.sentTo.set(email);
        this.submitting.set(false);
      },
      error: (err) => {
        const apiError = toApiError(err);
        this.error.set(
          apiError.status === 429
            ? {
                status: 429,
                title: 'Too many requests',
                detail: 'Please wait a few minutes before asking for another reset link.',
              }
            : apiError,
        );
        this.submitting.set(false);
      },
    });
  }

  /** Back to the form, e.g. to correct a typo in the address. */
  tryAgain(): void {
    this.sentTo.set(null);
  }
}
