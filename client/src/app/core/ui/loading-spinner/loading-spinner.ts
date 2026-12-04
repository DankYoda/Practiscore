import { Component } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-loading-spinner',
  imports: [MatProgressSpinnerModule],
  template: `
    <div class="loading-spinner" role="status" aria-label="Loading">
      <mat-spinner diameter="32" strokeWidth="3"></mat-spinner>
      <span class="loading-spinner__label">Loading…</span>
    </div>
  `,
  styles: `
    .loading-spinner {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 64px 0;
    }

    .loading-spinner__label {
      font-size: 0.82rem;
      font-weight: 500;
      color: var(--mac-text-secondary);
    }
  `,
})
export class LoadingSpinner {}
