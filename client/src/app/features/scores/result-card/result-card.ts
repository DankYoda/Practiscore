import { Component, computed, inject, input, output } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { API_DATE_TIMEZONE } from '../../../core/api/api-date';
import {
  formatResultSummaryText,
  renderResultCardPngDataUrl,
  resultCardFilename,
  ShareableResultCardData,
} from './result-card-export';

@Component({
  selector: 'app-result-card',
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatIconModule],
  templateUrl: './result-card.html',
  styleUrl: './result-card.css',
})
export class ResultCard {
  protected readonly dateTimezone = API_DATE_TIMEZONE;
  private readonly snackBar = inject(MatSnackBar);

  readonly data = input.required<ShareableResultCardData>();
  readonly dismissible = input(true);
  readonly dismiss = output<void>();

  protected readonly hitPercents = computed(() => {
    const d = this.data();
    const total = d.alpha + d.charlie + d.delta + d.mike;
    if (total === 0) {
      return { alpha: 0, charlie: 0, delta: 0, mike: 0 };
    }
    return {
      alpha: (d.alpha / total) * 100,
      charlie: (d.charlie / total) * 100,
      delta: (d.delta / total) * 100,
      mike: (d.mike / total) * 100,
    };
  });

  protected async copySummary(): Promise<void> {
    const text = formatResultSummaryText(this.data());
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        this.snackBar.open('Match result copied to clipboard', 'Dismiss', { duration: 3000 });
        return;
      }
    } catch {
      // Fallback below
    }
    this.snackBar.open('Could not access clipboard in this browser', 'Dismiss', { duration: 3000 });
  }

  protected downloadPng(): void {
    const dataUrl = renderResultCardPngDataUrl(this.data());
    if (!dataUrl) {
      this.snackBar.open('PNG export is unavailable in this browser', 'Dismiss', { duration: 3000 });
      return;
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = resultCardFilename(this.data());
    document.body.appendChild(link);
    link.click();
    link.remove();
    this.snackBar.open('Match result card downloaded', 'Dismiss', { duration: 3000 });
  }
}
