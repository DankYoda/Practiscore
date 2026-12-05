import { fromApiDate } from '../../core/api/api-date';
import { Gathering } from '../../models/gathering';
import { Registration } from '../../models/registration';

export type TimeframeFilter = 'upcoming' | 'past' | 'all';
export type PriceFilter = 'all' | 'free' | 'paid';
export type RegistrationStatusKind = 'open' | 'closing_soon' | 'upcoming' | 'full' | 'closed' | 'past';

export interface RegistrationStatus {
  kind: RegistrationStatusKind;
  label: string;
}

export interface CapacitySummary {
  filled: number;
  capacity: number;
  remaining: number;
  percent: number;
  isFull: boolean;
  isLow: boolean;
  label: string;
}

export interface SquadGroup {
  squadNumber: number | null;
  label: string;
  capacity: number | null;
  members: Registration[];
  isFull: boolean;
  remaining: number | null;
}

export interface GatheringFilterCriteria {
  search: string;
  timeframe: TimeframeFilter;
  eventType: string | null;
  matchType: string | null;
  state: string | null;
  price: PriceFilter;
  openRegistrationOnly: boolean;
}

export interface CalendarDayCell {
  dayKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  gatherings: Gathering[];
}

export interface CalendarMonthData {
  year: number;
  monthIndex: number;
  label: string;
  days: CalendarDayCell[];
  eventCount: number;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** Formats a local Date into a "YYYY-MM-DD" calendar day key. */
export function formatLocalDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Formats a "YYYY-MM-DD" day key into a short label like "Dec 10". */
export function formatShortDay(dayKey: string): string {
  const parts = dayKey.split('-');
  if (parts.length !== 3) {
    return dayKey;
  }
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) {
    return dayKey;
  }
  return `${SHORT_MONTHS[monthIdx]} ${day}`;
}

/** Returns true if the gathering has already ended relative to todayDay ("YYYY-MM-DD"). */
export function isPastGathering(gathering: Gathering, todayDay: string): boolean {
  const endDay = fromApiDate(gathering.endDate) || fromApiDate(gathering.startDate);
  return Boolean(endDay) && endDay < todayDay;
}

/** Whole calendar days from fromDay ("YYYY-MM-DD") to toDay ("YYYY-MM-DD"). */
function calendarDaysBetween(fromDay: string, toDay: string): number | null {
  const fromMs = Date.parse(`${fromDay}T00:00:00Z`);
  const toMs = Date.parse(`${toDay}T00:00:00Z`);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) {
    return null;
  }
  return Math.round((toMs - fromMs) / 86_400_000);
}

/** Returns true if a registration status means shooters can currently sign up. */
export function isRegistrationOpen(status: RegistrationStatus | null): boolean {
  return status?.kind === 'open' || status?.kind === 'closing_soon';
}

/** Computes capacity progress and remaining spots for a gathering with a max capacity. */
export function getCapacitySummary(
  gathering: Gathering,
  overrideFilled?: number,
): CapacitySummary | null {
  const capacity = gathering.capacity;
  if (capacity == null || capacity <= 0) {
    return null;
  }
  const filled = Math.max(0, overrideFilled ?? gathering.registrationCount ?? 0);
  const remaining = Math.max(0, capacity - filled);
  const percent = Math.min(100, Math.round((filled / capacity) * 100));
  const isFull = remaining === 0;
  const isLow = !isFull && (remaining <= 5 || percent >= 80);

  let label: string;
  if (isFull) {
    label = `Full (${filled}/${capacity})`;
  } else if (isLow) {
    label = remaining === 1 ? '1 spot left' : `${remaining} spots left`;
  } else {
    label = `${filled} / ${capacity} spots`;
  }

  return { filled, capacity, remaining, percent, isFull, isLow, label };
}

/** Computes a user-facing registration status pill from the gathering's schedule and capacity. */
export function getRegistrationStatus(
  gathering: Gathering,
  todayDay: string,
  overrideFilled?: number,
): RegistrationStatus | null {
  if (isPastGathering(gathering, todayDay)) {
    return { kind: 'past', label: 'Completed' };
  }

  const openDay = fromApiDate(gathering.openDate);
  const closeDay = fromApiDate(gathering.closeDate);

  if (openDay && todayDay < openDay) {
    return { kind: 'upcoming', label: `Opens ${formatShortDay(openDay)}` };
  }
  if (closeDay && todayDay > closeDay) {
    return { kind: 'closed', label: 'Reg. closed' };
  }

  const capacity = getCapacitySummary(gathering, overrideFilled);
  if (capacity?.isFull) {
    return { kind: 'full', label: 'Full' };
  }

  if (closeDay) {
    const daysLeft = calendarDaysBetween(todayDay, closeDay);
    if (daysLeft !== null && daysLeft >= 0 && daysLeft <= 3) {
      if (daysLeft === 0) return { kind: 'closing_soon', label: 'Closes today' };
      if (daysLeft === 1) return { kind: 'closing_soon', label: 'Closes tomorrow' };
      return { kind: 'closing_soon', label: `Closes in ${daysLeft}d` };
    }
  }

  if (openDay || closeDay) {
    return { kind: 'open', label: 'Reg. open' };
  }
  return null;
}

/** Filters and sorts gatherings according to the active discovery criteria. */
export function filterGatherings(
  gatherings: readonly Gathering[],
  criteria: GatheringFilterCriteria,
  todayDay: string,
): Gathering[] {
  const search = criteria.search.trim().toLowerCase();

  const matches = gatherings.filter((g) => {
    const past = isPastGathering(g, todayDay);
    if (criteria.timeframe === 'upcoming' && past) {
      return false;
    }
    if (criteria.timeframe === 'past' && !past) {
      return false;
    }
    if (criteria.eventType && g.eventType !== criteria.eventType) {
      return false;
    }
    if (criteria.matchType && g.matchType !== criteria.matchType) {
      return false;
    }
    if (criteria.state && g.state !== criteria.state) {
      return false;
    }
    if (criteria.price === 'free' && g.price > 0) {
      return false;
    }
    if (criteria.price === 'paid' && g.price <= 0) {
      return false;
    }
    if (criteria.openRegistrationOnly) {
      const status = getRegistrationStatus(g, todayDay);
      if (!isRegistrationOpen(status)) {
        return false;
      }
    }
    if (search) {
      const haystack = [g.description, g.city, g.state, g.address, g.matchType, g.eventType]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search)) {
        return false;
      }
    }
    return true;
  });

  return matches.sort((a, b) =>
    criteria.timeframe === 'past'
      ? b.startDate.localeCompare(a.startDate)
      : a.startDate.localeCompare(b.startDate),
  );
}

/** Builds a Sunday-to-Saturday month grid with matching gatherings mapped to each day they span. */
export function buildCalendarMonth(
  year: number,
  monthIndex: number,
  gatherings: readonly Gathering[],
  todayDay: string,
): CalendarMonthData {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1));
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const leadingDays = firstOfMonth.getUTCDay(); // 0 = Sun ... 6 = Sat
  const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7;

  const ranges = gatherings
    .map((gathering) => {
      const startDay = fromApiDate(gathering.startDate);
      const endDay = fromApiDate(gathering.endDate) || startDay;
      return { gathering, startDay, endDay: endDay >= startDay ? endDay : startDay };
    })
    .filter((entry) => Boolean(entry.startDay));

  const monthEventIds = new Set<string>();
  const days: CalendarDayCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(Date.UTC(year, monthIndex, 1 - leadingDays + i));
    const cellYear = cellDate.getUTCFullYear();
    const cellMonth = cellDate.getUTCMonth();
    const cellDay = cellDate.getUTCDate();
    const inCurrentMonth = cellYear === year && cellMonth === monthIndex;
    const dayKey = `${cellYear}-${String(cellMonth + 1).padStart(2, '0')}-${String(cellDay).padStart(2, '0')}`;

    const dayGatherings = ranges
      .filter((r) => dayKey >= r.startDay && dayKey <= r.endDay)
      .map((r) => r.gathering)
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.description.localeCompare(b.description));

    if (inCurrentMonth) {
      for (const g of dayGatherings) {
        monthEventIds.add(g.id);
      }
    }

    days.push({
      dayKey,
      dayNumber: cellDay,
      inCurrentMonth,
      isToday: dayKey === todayDay,
      gatherings: dayGatherings,
    });
  }

  return {
    year,
    monthIndex,
    label: `${FULL_MONTHS[monthIndex]} ${year}`,
    days,
    eventCount: monthEventIds.size,
  };
}

/** Finds the nearest gathering's year/month relative to todayDay so users can jump straight to events. */
export function findNearestEventMonth(
  gatherings: readonly Gathering[],
  todayDay: string,
): { year: number; monthIndex: number; dayKey: string } | null {
  const dated = gatherings
    .map((g) => fromApiDate(g.startDate))
    .filter((d) => Boolean(d))
    .sort();

  if (dated.length === 0) {
    return null;
  }

  const nextUpcoming = dated.find((d) => d >= todayDay);
  const target = nextUpcoming ?? dated[dated.length - 1];
  const [y, m] = target.split('-').map(Number);
  return { year: y, monthIndex: m - 1, dayKey: target };
}

/** Groups registrations into numbered squads (1..squadCount) plus an Unsquadded bucket if present. */
export function buildSquadGroups(
  gathering: Gathering,
  registrations: readonly Registration[],
): SquadGroup[] {
  const bySquad = new Map<number, Registration[]>();
  const unsquadded: Registration[] = [];

  for (const reg of registrations) {
    if (reg.squad != null && reg.squad >= 1) {
      const list = bySquad.get(reg.squad) ?? [];
      list.push(reg);
      bySquad.set(reg.squad, list);
    } else {
      unsquadded.push(reg);
    }
  }

  const maxAssigned = bySquad.size > 0 ? Math.max(...bySquad.keys()) : 0;
  const count = Math.max(gathering.squadCount ?? 0, maxAssigned);
  const cap = gathering.squadCapacity ?? null;
  const groups: SquadGroup[] = [];

  for (let n = 1; n <= count; n++) {
    const members = bySquad.get(n) ?? [];
    const remaining = cap !== null ? Math.max(0, cap - members.length) : null;
    groups.push({
      squadNumber: n,
      label: `Squad ${n}`,
      capacity: cap,
      members,
      isFull: cap !== null && members.length >= cap,
      remaining,
    });
  }

  if (unsquadded.length > 0 && count > 0) {
    groups.push({
      squadNumber: null,
      label: 'Unsquadded',
      capacity: null,
      members: unsquadded,
      isFull: false,
      remaining: null,
    });
  }

  return groups;
}
