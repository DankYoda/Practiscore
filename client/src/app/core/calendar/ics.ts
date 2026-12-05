import { fromApiDate } from '../api/api-date';
import { hasCoords } from '../geo/geo';
import { Gathering } from '../../models/gathering';
import { Registration } from '../../models/registration';

export interface GatheringCalendarOptions {
  clubName?: string | null;
  registration?: Registration | null;
  eventUrl?: string | null;
  now?: Date;
}

/** Escapes special characters per RFC 5545 section 3.3.11. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/** Adds N days to a "YYYY-MM-DD" calendar day and returns "YYYYMMDD" for RFC 5545 VALUE=DATE. */
function toIcsDate(dayKey: string, addDays = 0): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + addDays));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

function toIcsTimestamp(date: Date): string {
  const iso = date.toISOString().replace(/[-:]/g, '');
  return `${iso.slice(0, 15)}Z`;
}

function slugifyFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${slug || 'practiscore-event'}.ics`;
}

function buildDescription(gathering: Gathering, options: GatheringCalendarOptions): string {
  const lines: string[] = [];
  const typeLabel = gathering.matchLevel
    ? `${gathering.matchType} ${gathering.eventType} (${gathering.matchLevel})`
    : `${gathering.matchType} ${gathering.eventType}`;
  lines.push(typeLabel);

  if (options.clubName) {
    lines.push(`Hosted by: ${options.clubName}`);
  }
  if (gathering.checkInTime) {
    lines.push(`Schedule: ${gathering.checkInTime}`);
  }
  if (gathering.roundCount) {
    lines.push(`Minimum round count: ~${gathering.roundCount} rounds`);
  }
  if (options.registration) {
    const r = options.registration;
    const parts = [
      r.division,
      r.classification ? `Class ${r.classification}` : null,
      r.powerFactor,
      r.squad ? `Squad ${r.squad}` : null,
    ].filter(Boolean);
    if (parts.length > 0) {
      lines.push(`My registration: ${parts.join(' · ')}`);
    }
  }
  if (gathering.matchBookUrl) {
    lines.push(`Match Book: ${gathering.matchBookUrl}`);
  }
  if (options.eventUrl) {
    lines.push(`Details: ${options.eventUrl}`);
  }
  if (gathering.waiver) {
    lines.push('', gathering.waiver);
  }
  return lines.join('\n');
}

function formatLocation(gathering: Gathering): string {
  return [gathering.address, gathering.city, gathering.state, gathering.country]
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(', ');
}

/** Builds an RFC 5545 iCalendar (.ics) document for a match or class. */
export function buildGatheringIcs(
  gathering: Gathering,
  options: GatheringCalendarOptions = {},
): string {
  const startDay = fromApiDate(gathering.startDate);
  const rawEnd = fromApiDate(gathering.endDate);
  const endDay = rawEnd && rawEnd >= startDay ? rawEnd : startDay;

  const dtStart = toIcsDate(startDay, 0);
  // RFC 5545 VALUE=DATE end date is exclusive.
  const dtEnd = toIcsDate(endDay, 1);
  const dtStamp = toIcsTimestamp(options.now ?? new Date());
  const location = formatLocation(gathering);
  const description = buildDescription(gathering, options);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PractiScore//Event Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:gathering-${gathering.id}@practiscore`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `DTEND;VALUE=DATE:${dtEnd}`,
    `SUMMARY:${escapeIcsText(gathering.description)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
  ];

  if (hasCoords(gathering)) {
    lines.push(`GEO:${gathering.latitude};${gathering.longitude}`);
  }
  const url = options.eventUrl || gathering.matchBookUrl;
  if (url) {
    lines.push(`URL:${url}`);
  }

  lines.push('END:VEVENT', 'END:VCALENDAR', '');
  return lines.join('\r\n');
}

/** Builds a Google Calendar "Add event" URL for a match or class. */
export function buildGoogleCalendarUrl(
  gathering: Gathering,
  options: GatheringCalendarOptions = {},
): string {
  const startDay = fromApiDate(gathering.startDate);
  const rawEnd = fromApiDate(gathering.endDate);
  const endDay = rawEnd && rawEnd >= startDay ? rawEnd : startDay;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: gathering.description,
    dates: `${toIcsDate(startDay, 0)}/${toIcsDate(endDay, 1)}`,
    location: formatLocation(gathering),
    details: buildDescription(gathering, options),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Triggers a browser download of the generated .ics file. */
export function downloadGatheringIcs(
  gathering: Gathering,
  options: GatheringCalendarOptions = {},
): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return;
  }
  const content = buildGatheringIcs(gathering, options);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = slugifyFilename(gathering.description);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
