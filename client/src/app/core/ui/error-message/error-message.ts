import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ApiError } from '../../api/http-error';

@Component({
  selector: 'app-error-message',
  imports: [MatIconModule],
  template: `
    <div class="error-message" role="alert">
      <div class="error-message__icon">
        <mat-icon>error_outline</mat-icon>
      </div>
      <div class="error-message__body">
        <p class="error-message__title">{{ error().title }}</p>
        @if (error().detail) {
          <p class="error-message__detail">{{ error().detail }}</p>
        }
      </div>
    </div>
  `,
  styles: `
    .error-message {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      padding: 14px 16px;
      border-radius: var(--mac-radius-md, 12px);
      background: var(--mac-red-soft, rgba(255, 59, 48, 0.12));
      border: 1px solid rgba(255, 59, 48, 0.24);
      color: var(--mac-red, #d70015);
      margin-bottom: 16px;
    }

    .error-message__icon {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
    }

    .error-message__icon mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .error-message__body {
      min-width: 0;
    }

    .error-message__title {
      font-weight: 600;
      font-size: 0.88rem;
      margin: 0;
    }

    .error-message__detail {
      margin: 3px 0 0;
      font-size: 0.82rem;
      color: var(--mac-text-primary);
      opacity: 0.82;
    }
  `,
})
export class ErrorMessage {
  readonly error = input.required<ApiError>();
}
