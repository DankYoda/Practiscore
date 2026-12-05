import { Gathering } from '../../models/gathering';
import { Registration } from '../../models/registration';
import { buildGatheringIcs, buildGoogleCalendarUrl, escapeIcsText } from './ics';

const SAMPLE_MATCH: Gathering = {
  id: 'match-42',
  address: '4800 Range Rd',
  city: 'Austin',
  state: 'TX',
  country: 'US',
  latitude: 30.2145,
  longitude: -97.7681,
  description: 'Lone Star Classic, Level II',
  openDate: '2026-12-01T00:00:00Z',
  closeDate: '2027-01-12T00:00:00Z',
  startDate: '2027-01-16T00:00:00Z',
  endDate: '2027-01-17T00:00:00Z',
  price: 125,
  roundCount: 280,
  matchLevel: 'Level II',
  checkInTime: '7:30 AM check-in; 8:30 AM first shot',
  matchBookUrl: 'https://austinpractical.example.com/book.pdf',
  waiver: 'Cold range rules apply.',
  eventType: 'match',
  matchType: 'USPSA',
  club: '/club/1',
};

const SAMPLE_REG: Registration = {
  id: 'reg-1',
  division: 'Carry Optics',
  classification: 'A',
  powerFactor: 'MINOR',
  memberNumber: 'A128451',
  category: 0,
  squad: 2,
  user: '/user/u-1',
  gathering: '/club/1/gathering/match-42',
};

describe('calendar export helpers', () => {
  it('escapes RFC 5545 special characters', () => {
    expect(escapeIcsText('A, B; C\\D\nE')).toBe('A\\, B\\; C\\\\D\\nE');
  });

  it('builds a valid RFC 5545 multi-day all-day .ics file with registration and geo metadata', () => {
    const ics = buildGatheringIcs(SAMPLE_MATCH, {
      clubName: 'Austin Practical Shooters',
      registration: SAMPLE_REG,
      eventUrl: 'https://app.example.com/matches/match-42',
      now: new Date('2026-12-05T18:00:00Z'),
    });

    expect(ics).toContain('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n');
    expect(ics).toContain('UID:gathering-match-42@practiscore\r\n');
    expect(ics).toContain('DTSTAMP:20261205T180000Z\r\n');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270116\r\n');
    // Exclusive end date: Jan 17 inclusive -> Jan 18 exclusive
    expect(ics).toContain('DTEND;VALUE=DATE:20270118\r\n');
    expect(ics).toContain('SUMMARY:Lone Star Classic\\, Level II\r\n');
    expect(ics).toContain('LOCATION:4800 Range Rd\\, Austin\\, TX\\, US\r\n');
    expect(ics).toContain('GEO:30.2145;-97.7681\r\n');
    expect(ics).toContain('Hosted by: Austin Practical Shooters');
    expect(ics).toContain('Carry Optics · Class A · MINOR · Squad 2');
    expect(ics).toContain('URL:https://app.example.com/matches/match-42\r\n');
    expect(ics.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n')).toBe(true);
  });

  it('builds a Google Calendar template link with exclusive end date', () => {
    const url = buildGoogleCalendarUrl(SAMPLE_MATCH, { clubName: 'Austin Practical Shooters' });
    const parsed = new URL(url);

    expect(parsed.origin).toBe('https://calendar.google.com');
    expect(parsed.searchParams.get('action')).toBe('TEMPLATE');
    expect(parsed.searchParams.get('text')).toBe('Lone Star Classic, Level II');
    expect(parsed.searchParams.get('dates')).toBe('20270116/20270118');
    expect(parsed.searchParams.get('location')).toBe('4800 Range Rd, Austin, TX, US');
    expect(parsed.searchParams.get('details')).toContain('Austin Practical Shooters');
  });
});
