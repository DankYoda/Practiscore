import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError, toApiError } from '../../../core/api/http-error';
import { ErrorMessage } from '../../../core/ui/error-message/error-message';

type VerifyState = 'verifying' | 'verified' | 'invalid' | 'failed';
type ResendState = 'idle' | 'sending' | 'sent';

/**
 * Opened from the link in a verification email: /verify?userId=…&token=…
 * Verifies straight away; there is nothing for the user to fill in.
 */
@Component({
  selector: 'app-verify-email',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, ErrorMessage],
  templateUrl: './verify-email.html',
  styleUrl: './verify-email.css',
})
export class VerifyEmail implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly userId = this.params.get('userId');
  private readonly token = this.params.get('token');

  protected readonly state = signal<VerifyState>(
    this.userId && this.token ? 'verifying' : 'invalid',
  );
  /** Set when verifying fails for a reason other than a bad link, e.g. the API is down. */
  protected readonly error = signal<ApiError | null>(null);

  protected readonly resendState = signal<ResendState>('idle');
  protected readonly resendError = signal<ApiError | null>(null);

  ngOnInit(): void {
    if (this.state() === 'verifying') {
      this.verify();
    }
  }

  protected verify(): void {
    if (!this.userId || !this.token) {
      return;
    }
    this.state.set('verifying');
    this.error.set(null);

    this.auth.verifyEmail(this.userId, this.token).subscribe({
      next: () => {
        this.state.set('verified');
        // If this browser is signed in, pick up the new emailVerified flag.
        if (this.auth.currentUser()) {
          this.auth.refreshSession().subscribe();
        }
      },
      error: (err) => {
        const apiError = toApiError(err);
        if (apiError.status === 400 || apiError.status === 401 || apiError.status === 404) {
          this.state.set('invalid');
        } else {
          this.error.set(apiError);
          this.state.set('failed');
        }
      },
    });
  }

  protected resend(): void {
    if (!this.userId) {
      return;
    }
    this.resendState.set('sending');
    this.resendError.set(null);

    this.auth.resendVerificationEmail(this.userId).subscribe({
      next: () => this.resendState.set('sent'),
      error: (err) => {
        this.resendError.set(toApiError(err));
        this.resendState.set('idle');
      },
    });
  }
}
