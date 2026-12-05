import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { Score } from '../../../models/score';
import { UserPublicProfile } from '../../../models/user';
import {
  availableSeasonYears,
  buildSeasonStandings,
  ClubMatchData,
} from './season-standings';

const SHOOTERS: UserPublicProfile[] = [
  {
    id: 'u-1',
    firstName: 'Sarah',
    lastName: 'Chen',
    username: 'sarah_chen',
    titles: '',
    guns: '',
    optics: '',
    ammo: '',
    instagramHandle: '',
    bio: '',
    homeClub: null,
  },
  {
    id: 'u-2',
    firstName: 'Elena',
    lastName: 'Brooks',
    username: 'elena_brooks',
    displayAlias: 'Elena B.',
    useAliasPublicly: true,
    titles: '',
    guns: '',
    optics: '',
    ammo: '',
    instagramHandle: '',
    bio: '',
    homeClub: null,
  },
];

function makeGathering(id: string, date: string, matchType = 'USPSA'): Gathering {
  return {
    id,
    address: '4800 Range Rd',
    city: 'Austin',
    state: 'TX',
    country: 'US',
    description: `Match ${id}`,
    openDate: date,
    closeDate: date,
    startDate: date,
    endDate: date,
    price: 25,
    waiver: '',
    eventType: 'match',
    matchType,
    club: '/club/c-1',
  };
}

function makeReg(id: string, userId: string, gatheringId: string, division: string): Registration {
  return {
    id,
    division,
    classification: 'A',
    powerFactor: 'MINOR',
    memberNumber: 'A100',
    category: 0,
    user: `/user/${userId}`,
    gathering: `/club/c-1/gathering/${gatheringId}`,
  };
}

function makeScore(id: string, userId: string, gatheringId: string, alpha: number, charlie: number): Score {
  return {
    id,
    alpha,
    charlie,
    delta: 0,
    mike: 0,
    noShoot: 0,
    user: `/user/${userId}`,
    gathering: `/club/c-1/gathering/${gatheringId}`,
  };
}

const MATCHES: ClubMatchData[] = [
  {
    gathering: makeGathering('m1', '2026-10-10T00:00:00Z', 'USPSA'),
    registrations: [
      makeReg('r1', 'u-1', 'm1', 'Carry Optics'),
      makeReg('r2', 'u-2', 'm1', 'Production'),
    ],
    scores: [
      makeScore('s1', 'u-1', 'm1', 100, 0), // 500 pts -> 100%
      makeScore('s2', 'u-2', 'm1', 80, 0), // 400 pts -> 80%
    ],
  },
  {
    gathering: makeGathering('m2', '2026-11-14T00:00:00Z', 'USPSA'),
    registrations: [
      makeReg('r3', 'u-1', 'm2', 'Carry Optics'),
      makeReg('r4', 'u-2', 'm2', 'Production'),
    ],
    scores: [
      makeScore('s3', 'u-1', 'm2', 90, 0), // 450 pts -> 90%
      makeScore('s4', 'u-2', 'm2', 100, 0), // 500 pts -> 100%
    ],
  },
  {
    gathering: makeGathering('m3', '2026-12-12T00:00:00Z', 'USPSA'),
    registrations: [
      makeReg('r5', 'u-1', 'm3', 'Carry Optics'),
      makeReg('r6', 'u-2', 'm3', 'Production'),
    ],
    scores: [
      makeScore('s5', 'u-1', 'm3', 60, 0), // 300 pts -> 60%
      makeScore('s6', 'u-2', 'm3', 100, 0), // 500 pts -> 100%
    ],
  },
];

describe('season-standings helpers', () => {
  it('computes season standings, wins, alias names, and Best N drop rules', () => {
    expect(availableSeasonYears(MATCHES)).toEqual([2026]);

    const all = buildSeasonStandings(MATCHES, SHOOTERS, {
      year: 2026,
      matchType: null,
      division: null,
      bestN: null,
    });

    expect(all.scoredMatchCount).toBe(3);
    expect(all.rows.map((r) => ({ name: r.shooterName, pts: r.seriesPoints, wins: r.wins }))).toEqual([
      { name: 'Elena B.', pts: 280, wins: 2 },
      { name: 'Sarah Chen', pts: 250, wins: 1 },
    ]);

    const best2 = buildSeasonStandings(MATCHES, SHOOTERS, {
      year: 2026,
      matchType: null,
      division: null,
      bestN: 2,
    });
    expect(best2.rows[0].shooterName).toBe('Elena B.');
    expect(best2.rows[0].seriesPoints).toBe(200); // top 2: 100 + 100
    expect(best2.rows[0].matchesCounted).toBe(2);
    expect(best2.rows[1].seriesPoints).toBe(190); // top 2: 100 + 90 (drops 60%)
  });

  it('re-normalizes match winners within a division filter', () => {
    const coOnly = buildSeasonStandings(MATCHES, SHOOTERS, {
      year: 2026,
      matchType: 'USPSA',
      division: 'Carry Optics',
      bestN: null,
    });
    expect(coOnly.rows).toHaveLength(1);
    expect(coOnly.rows[0].shooterName).toBe('Sarah Chen');
    expect(coOnly.rows[0].seriesPoints).toBe(300); // won Carry Optics in all 3 matches
    expect(coOnly.rows[0].wins).toBe(3);
  });
});
