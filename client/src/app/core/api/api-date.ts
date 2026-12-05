/**
 * Match dates are calendar days. The API stores them as timestamps without a time zone,
 * so the client sends and reads them as midnight UTC. Display them with the `date` pipe's
 * time zone set to `API_DATE_TIMEZONE`, or they shift a day west of Greenwich.
 */
export const API_DATE_TIMEZONE = 'UTC';

/** "2026-12-05" (from an `<input type="date">`) -> "2026-12-05T00:00:00Z". */
export function toApiDate(day: string): string {
  return `${day}T00:00:00Z`;
}

/** An API timestamp -> "2026-12-05", the UTC calendar day, for an `<input type="date">`. */
export function fromApiDate(timestamp: string): string {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}
