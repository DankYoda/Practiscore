import { Gathering } from '../../models/gathering';
import {
  buildCalendarMonth,
  buildSquadGroups,
  filterGatherings,
  findNearestEventMonth,
  GatheringFilterCriteria,
  getCapacitySummary,
  getRegistrationStatus,
  isPastGathering,
  isRegistrationOpen,
} from './gathering-discovery';

function makeGathering(overrides: Partial<Gathering>): Gathering {
  return {
    id: '1',
    address: '100 Range Rd',
    city: 'Austin',
    state: 'TX',
    country: 'US',
    description: 'Monthly USPSA Match',
    openDate: '2026-12-01T00:00:00Z',
    closeDate: '2026-12-14T00:00:00Z',
    startDate: '2026-12-15T00:00:00Z',
    endDate: '2026-12-15T00:00:00Z',
    price: 25,
    waiver: '',
    eventType: 'match',
    matchType: 'USPSA',
    club: '/club/1',
    ...overrides,
  };
}

const DEFAULT_CRITERIA: GatheringFilterCriteria = {
  search: '',
  timeframe: 'all',
  eventType: null,
  matchType: null,
  state: null,
  price: 'all',
  openRegistrationOnly: false,
};

describe('gathering discovery helpers', () => {
  const today = '2026-12-04';

  const pastMatch = makeGathering({
    id: 'past',
    description: 'November Club Match',
    city: 'Dallas',
    state: 'TX',
    openDate: '2026-11-01T00:00:00Z',
    closeDate: '2026-11-19T00:00:00Z',
    startDate: '2026-11-20T00:00:00Z',
    endDate: '2026-11-20T00:00:00Z',
    price: 20,
    eventType: 'match',
    matchType: 'USPSA',
  });

  const openFreeClass = makeGathering({
    id: 'class',
    description: 'Intro to Practical Shooting',
    city: 'Denver',
    state: 'CO',
    openDate: '2026-12-01T00:00:00Z',
    closeDate: '2026-12-10T00:00:00Z',
    startDate: '2026-12-12T00:00:00Z',
    endDate: '2026-12-13T00:00:00Z',
    price: 0,
    eventType: 'class',
    matchType: 'Steel Challenge',
  });

  const futureRegMatch = makeGathering({
    id: 'future',
    description: 'Winter Section Championship',
    city: 'Austin',
    state: 'TX',
    openDate: '2026-12-20T00:00:00Z',
    closeDate: '2027-01-10T00:00:00Z',
    startDate: '2027-01-15T00:00:00Z',
    endDate: '2027-01-16T00:00:00Z',
    price: 150,
    eventType: 'match',
    matchType: 'USPSA',
  });

  const closedUpcomingMatch = makeGathering({
    id: 'closed',
    description: 'Saturday Steel',
    city: 'Boise',
    state: 'ID',
    openDate: '2026-11-20T00:00:00Z',
    closeDate: '2026-12-03T00:00:00Z',
    startDate: '2026-12-05T00:00:00Z',
    endDate: '2026-12-05T00:00:00Z',
    price: 15,
    eventType: 'match',
    matchType: 'Steel Challenge',
  });

  const all = [futureRegMatch, pastMatch, openFreeClass, closedUpcomingMatch];

  it('computes registration statuses accurately', () => {
    expect(isPastGathering(pastMatch, today)).toBe(true);
    expect(isPastGathering(openFreeClass, today)).toBe(false);

    expect(getRegistrationStatus(pastMatch, today)).toEqual({
      kind: 'past',
      label: 'Completed',
    });
    expect(getRegistrationStatus(openFreeClass, today)).toEqual({
      kind: 'open',
      label: 'Reg. open',
    });
    expect(getRegistrationStatus(futureRegMatch, today)).toEqual({
      kind: 'upcoming',
      label: 'Opens Dec 20',
    });
    expect(getRegistrationStatus(closedUpcomingMatch, today)).toEqual({
      kind: 'closed',
      label: 'Reg. closed',
    });
  });

  it('filters by timeframe and sorts upcoming ascending and past descending', () => {
    const upcoming = filterGatherings(all, { ...DEFAULT_CRITERIA, timeframe: 'upcoming' }, today);
    expect(upcoming.map((g) => g.id)).toEqual(['closed', 'class', 'future']);

    const past = filterGatherings(all, { ...DEFAULT_CRITERIA, timeframe: 'past' }, today);
    expect(past.map((g) => g.id)).toEqual(['past']);
  });

  it('filters by event type, match type, state, price, open registration, and search', () => {
    expect(
      filterGatherings(all, { ...DEFAULT_CRITERIA, eventType: 'class' }, today).map((g) => g.id),
    ).toEqual(['class']);

    expect(
      filterGatherings(all, { ...DEFAULT_CRITERIA, matchType: 'Steel Challenge' }, today).map(
        (g) => g.id,
      ),
    ).toEqual(['closed', 'class']);

    expect(
      filterGatherings(all, { ...DEFAULT_CRITERIA, state: 'TX' }, today).map((g) => g.id),
    ).toEqual(['past', 'future']);

    expect(
      filterGatherings(all, { ...DEFAULT_CRITERIA, price: 'free' }, today).map((g) => g.id),
    ).toEqual(['class']);

    expect(
      filterGatherings(all, { ...DEFAULT_CRITERIA, price: 'paid' }, today).map((g) => g.id),
    ).toEqual(['past', 'closed', 'future']);

    expect(
      filterGatherings(all, { ...DEFAULT_CRITERIA, openRegistrationOnly: true }, today).map(
        (g) => g.id,
      ),
    ).toEqual(['class']);

    expect(
      filterGatherings(all, { ...DEFAULT_CRITERIA, search: 'denver' }, today).map((g) => g.id),
    ).toEqual(['class']);
  });

  it('builds a calendar month grid spanning multi-day events across each day', () => {
    const dec = buildCalendarMonth(2026, 11, all, today);
    expect(dec.label).toBe('December 2026');
    expect(dec.days.length % 7).toBe(0);
    expect(dec.eventCount).toBe(2); // closedUpcomingMatch (Dec 5) + openFreeClass (Dec 12-13)

    const dec4 = dec.days.find((d) => d.dayKey === '2026-12-04');
    expect(dec4?.isToday).toBe(true);

    const dec12 = dec.days.find((d) => d.dayKey === '2026-12-12');
    const dec13 = dec.days.find((d) => d.dayKey === '2026-12-13');
    expect(dec12?.gatherings.map((g) => g.id)).toEqual(['class']);
    expect(dec13?.gatherings.map((g) => g.id)).toEqual(['class']);
  });

  it('finds the nearest upcoming event month relative to today', () => {
    expect(findNearestEventMonth([futureRegMatch], today)).toEqual({
      year: 2027,
      monthIndex: 0,
      dayKey: '2027-01-15',
    });

    expect(findNearestEventMonth([pastMatch], today)).toEqual({
      year: 2026,
      monthIndex: 10,
      dayKey: '2026-11-20',
    });

    expect(findNearestEventMonth([], today)).toBeNull();
  });

  it('detects closing-soon and full registration statuses and computes capacity summaries', () => {
    const closingTomorrow = makeGathering({
      id: 'soon',
      openDate: '2026-12-01T00:00:00Z',
      closeDate: '2026-12-05T00:00:00Z',
      startDate: '2026-12-06T00:00:00Z',
      endDate: '2026-12-06T00:00:00Z',
      capacity: 10,
      registrationCount: 8,
    });
    const fullMatch = makeGathering({
      id: 'full',
      openDate: '2026-12-01T00:00:00Z',
      closeDate: '2026-12-18T00:00:00Z',
      startDate: '2026-12-19T00:00:00Z',
      endDate: '2026-12-19T00:00:00Z',
      capacity: 2,
      registrationCount: 2,
    });

    const soonStatus = getRegistrationStatus(closingTomorrow, today);
    expect(soonStatus).toEqual({ kind: 'closing_soon', label: 'Closes tomorrow' });
    expect(isRegistrationOpen(soonStatus)).toBe(true);

    const fullStatus = getRegistrationStatus(fullMatch, today);
    expect(fullStatus).toEqual({ kind: 'full', label: 'Full' });
    expect(isRegistrationOpen(fullStatus)).toBe(false);

    expect(getCapacitySummary(closingTomorrow)).toEqual({
      filled: 8,
      capacity: 10,
      remaining: 2,
      percent: 80,
      isFull: false,
      isLow: true,
      label: '2 spots left',
    });

    expect(getCapacitySummary(fullMatch)).toEqual({
      filled: 2,
      capacity: 2,
      remaining: 0,
      percent: 100,
      isFull: true,
      isLow: false,
      label: 'Full (2/2)',
    });

    // openRegistrationOnly includes closing_soon and excludes full
    expect(
      filterGatherings(
        [closingTomorrow, fullMatch],
        { ...DEFAULT_CRITERIA, openRegistrationOnly: true },
        today,
      ).map((g) => g.id),
    ).toEqual(['soon']);
  });

  it('builds numbered squad groups plus an Unsquadded bucket when applicable', () => {
    const g = makeGathering({ squadCount: 3, squadCapacity: 2 });
    const regs = [
      { id: 'r1', division: 'Carry Optics', classification: 'A', powerFactor: 'MINOR', memberNumber: 'A1', category: 0, squad: 1, user: '/user/u1', gathering: '/club/1/gathering/1' },
      { id: 'r2', division: 'Carry Optics', classification: 'M', powerFactor: 'MINOR', memberNumber: 'A2', category: 0, squad: 1, user: '/user/u2', gathering: '/club/1/gathering/1' },
      { id: 'r3', division: 'Limited', classification: 'B', powerFactor: 'MAJOR', memberNumber: 'A3', category: 0, squad: null, user: '/user/u3', gathering: '/club/1/gathering/1' },
    ];

    const groups = buildSquadGroups(g, regs);
    expect(groups.map((sq) => ({ label: sq.label, count: sq.members.length, isFull: sq.isFull, remaining: sq.remaining }))).toEqual([
      { label: 'Squad 1', count: 2, isFull: true, remaining: 0 },
      { label: 'Squad 2', count: 0, isFull: false, remaining: 2 },
      { label: 'Squad 3', count: 0, isFull: false, remaining: 2 },
      { label: 'Unsquadded', count: 1, isFull: false, remaining: null },
    ]);
  });
});
