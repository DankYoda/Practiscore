import { Component, computed, input, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { API_DATE_TIMEZONE } from '../../../core/api/api-date';
import { Gathering } from '../../../models/gathering';
import {
  buildCalendarMonth,
  CalendarDayCell,
  findNearestEventMonth,
  formatLocalDay,
  formatShortDay,
  getRegistrationStatus,
  RegistrationStatus,
} from '../gathering-discovery';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

@Component({
  selector: 'app-gathering-calendar',
  imports: [RouterLink, DatePipe, CurrencyPipe, MatButtonModule, MatIconModule],
  templateUrl: './gathering-calendar.html',
  styleUrl: './gathering-calendar.css',
})
export class GatheringCalendar {
  protected readonly dateTimezone = API_DATE_TIMEZONE;
  protected readonly weekdays = WEEKDAYS;
  protected readonly maxChipsPerDay = 3;

  readonly gatherings = input.required<Gathering[]>();
  readonly todayDay = input<string>(formatLocalDay(new Date()));

  private readonly now = new Date();
  protected readonly viewYear = signal(this.now.getFullYear());
  protected readonly viewMonth = signal(this.now.getMonth());
  protected readonly selectedDayKey = signal<string>(formatLocalDay(this.now));

  protected readonly monthData = computed(() =>
    buildCalendarMonth(this.viewYear(), this.viewMonth(), this.gatherings(), this.todayDay()),
  );

  protected readonly nearestEvent = computed(() =>
    findNearestEventMonth(this.gatherings(), this.todayDay()),
  );

  protected readonly canJumpToNearest = computed(() => {
    const nearest = this.nearestEvent();
    if (!nearest || this.monthData().eventCount > 0) {
      return false;
    }
    return nearest.year !== this.viewYear() || nearest.monthIndex !== this.viewMonth();
  });

  protected readonly selectedCell = computed<CalendarDayCell | null>(() => {
    const key = this.selectedDayKey();
    return this.monthData().days.find((d) => d.dayKey === key) ?? null;
  });

  protected readonly selectedDayLabel = computed(() => formatShortDay(this.selectedDayKey()));

  protected prevMonth(): void {
    const month = this.viewMonth();
    if (month === 0) {
      this.viewYear.update((y) => y - 1);
      this.viewMonth.set(11);
    } else {
      this.viewMonth.set(month - 1);
    }
  }

  protected nextMonth(): void {
    const month = this.viewMonth();
    if (month === 11) {
      this.viewYear.update((y) => y + 1);
      this.viewMonth.set(0);
    } else {
      this.viewMonth.set(month + 1);
    }
  }

  protected goToday(): void {
    const [y, m] = this.todayDay().split('-').map(Number);
    this.viewYear.set(y);
    this.viewMonth.set(m - 1);
    this.selectedDayKey.set(this.todayDay());
  }

  protected jumpToNearestEvent(): void {
    const nearest = this.nearestEvent();
    if (!nearest) {
      return;
    }
    this.viewYear.set(nearest.year);
    this.viewMonth.set(nearest.monthIndex);
    this.selectedDayKey.set(nearest.dayKey);
  }

  protected selectDay(cell: CalendarDayCell): void {
    this.selectedDayKey.set(cell.dayKey);
    if (!cell.inCurrentMonth) {
      const [y, m] = cell.dayKey.split('-').map(Number);
      this.viewYear.set(y);
      this.viewMonth.set(m - 1);
    }
  }

  protected registrationStatus(g: Gathering): RegistrationStatus | null {
    return getRegistrationStatus(g, this.todayDay());
  }
}
