import { Club } from '../../models/club';
import { Gathering } from '../../models/gathering';
import { Registration } from '../../models/registration';
import { buildDashboardSummary, formatCountdown } from './dashboard.helpers';

const CLUBS: Club[] = [
  {
    id: 'club-1',
    name: 'Austin Practical Shooters',
    email: 'info@austin.example.com',
    address: '4800 Range Rd, Austin, TX',
    socials: '',
    website: '',
  },
  {
    id: 'club-2',
    name: 'Front Range Action Pistol',
    email: 'info@denver.example.com',
    address: '12900 E 104th Ave, Denver, CO',
    socials: '',
    website: '',
  },
];

function makeGathering(overrides: Partial<Gathering>): Gathering {
  return {
    id: 'g-1',
    address: '4800 Range Rd',
    city: 'Austin',
    state: 'TX',
    country: 'US',
    description: 'December USPSA Club Match',
    openDate: '2026-12-01T00:00:00Z',
    closeDate: '2026-12-11T00:00:00Z',
    startDate: '2026-12-12T00:00:00Z',
    endDate: '2026-12-12T00:00:00Z',
    price: 25,
    waiver: '',
    eventType: 'match',
    matchType: 'USPSA',
    club: '/club/club-1',
    ...overrides,
  };
}

describe('dashboard helpers', () => {
  const today = '2026-12-04';

  it('formats relative countdowns for today, tomorrow, multi-day in progress, and future days', () => {
    expect(
      formatCountdown(
        makeGathering({ startDate: '2026-12-04T00:00:00Z', endDate: '2026-12-04T00:00:00Z' }),
        today,
      ),
    ).toBe('Today');

    expect(
      formatCountdown(
        makeGathering({ startDate: '2026-12-03T00:00:00Z', endDate: '2026-12-05T00:00:00Z' }),
        today,
      ),
    ).toBe('In progress');

    expect(
      formatCountdown(
        makeGathering({ startDate: '2026-12-05T00:00:00Z', endDate: '2026-12-05T00:00:00Z' }),
        today,
      ),
    ).toBe('Tomorrow');

    expect(
      formatCountdown(
        makeGathering({ startDate: '2026-12-12T00:00:00Z', endDate: '2026-12-12T00:00:00Z' }),
        today,
      ),
    ).toBe('In 8 days');

    expect(
      formatCountdown(
        makeGathering({ startDate: '2026-11-14T00:00:00Z', endDate: '2026-11-14T00:00:00Z' }),
        today,
      ),
    ).toBeNull();
  });

  it('partitions upcoming/past registrations, home club events, and open-to-join matches', () => {
    const upcomingMine = makeGathering({
      id: 'g-mine',
      description: 'December USPSA Club Match',
      startDate: '2026-12-12T00:00:00Z',
      endDate: '2026-12-12T00:00:00Z',
      club: '/club/club-1',
    });

    const homeClubOpen = makeGathering({
      id: 'g-home-open',
      description: 'New Shooter Orientation',
      openDate: '2026-11-20T00:00:00Z',
      closeDate: '2026-12-05T00:00:00Z',
      startDate: '2026-12-06T00:00:00Z',
      endDate: '2026-12-06T00:00:00Z',
      price: 0,
      eventType: 'class',
      club: '/club/club-1',
    });

    const otherOpen = makeGathering({
      id: 'g-other-open',
      description: 'Denver Clinic',
      openDate: '2026-12-01T00:00:00Z',
      closeDate: '2026-12-10T00:00:00Z',
      startDate: '2026-12-12T00:00:00Z',
      endDate: '2026-12-13T00:00:00Z',
      club: '/club/club-2',
    });

    const pastMine = makeGathering({
      id: 'g-past',
      description: 'November USPSA Club Match',
      openDate: '2026-11-01T00:00:00Z',
      closeDate: '2026-11-13T00:00:00Z',
      startDate: '2026-11-14T00:00:00Z',
      endDate: '2026-11-14T00:00:00Z',
      club: '/club/club-1',
    });

    const registrations: Registration[] = [
      {
        id: 'reg-1',
        division: 'Carry Optics',
        classification: 'A',
        powerFactor: 'MINOR',
        memberNumber: 'A128451',
        category: 0,
        user: '/user/u-1',
        gathering: '/club/club-1/gathering/g-mine',
      },
      {
        id: 'reg-2',
        division: 'Carry Optics',
        classification: 'A',
        powerFactor: 'MINOR',
        memberNumber: 'A128451',
        category: 0,
        user: '/user/u-1',
        gathering: '/club/club-1/gathering/g-past',
      },
    ];

    const summary = buildDashboardSummary(
      [upcomingMine, homeClubOpen, otherOpen, pastMine],
      registrations,
      CLUBS,
      'club-1',
      today,
      new Set(['club-2']),
    );

    expect(summary.upcomingRegistered.map((i) => i.gathering.id)).toEqual(['g-mine']);
    expect(summary.upcomingRegistered[0].clubName).toBe('Austin Practical Shooters');
    expect(summary.nextEventCountdown).toBe('In 8 days');

    expect(summary.pastRegistered.map((i) => i.gathering.id)).toEqual(['g-past']);
    expect(summary.homeClub?.name).toBe('Austin Practical Shooters');
    expect(summary.followedClubs.map((c) => c.id)).toEqual(['club-1', 'club-2']);
    expect(summary.followedClubsUpcoming.map((i) => i.gathering.id)).toEqual([
      'g-home-open',
      'g-mine',
      'g-other-open',
    ]);
    expect(summary.homeClubUpcoming.map((i) => ({ id: i.gathering.id, reg: i.isRegistered }))).toEqual(
      [
        { id: 'g-home-open', reg: false },
        { id: 'g-mine', reg: true },
      ],
    );

    // Open-to-join excludes already-registered and sorts by closeDate soonest first
    expect(summary.openToJoin.map((i) => i.gathering.id)).toEqual(['g-home-open', 'g-other-open']);
  });
});
