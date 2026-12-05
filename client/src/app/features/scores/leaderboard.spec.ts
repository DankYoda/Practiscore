import { Registration } from '../../models/registration';
import { Score } from '../../models/score';
import { UserPublicProfile } from '../../models/user';
import {
  buildLeaderboard,
  computeAlphaPercent,
  computePoints,
  decodeCategories,
} from './leaderboard';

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
    firstName: 'Marcus',
    lastName: 'Vega',
    username: 'marcus_vega',
    titles: '',
    guns: '',
    optics: '',
    ammo: '',
    instagramHandle: '',
    bio: '',
    homeClub: null,
  },
];

const REGISTRATIONS: Registration[] = [
  {
    id: 'r-1',
    division: 'Carry Optics',
    classification: 'M',
    powerFactor: 'MINOR',
    memberNumber: 'TY94210',
    category: 1 << 3, // Lady
    user: '/user/u-1',
    gathering: '/club/1/gathering/g-1',
  },
  {
    id: 'r-2',
    division: 'Limited',
    classification: 'B',
    powerFactor: 'MAJOR',
    memberNumber: 'A139802',
    category: 1 << 5, // Military
    user: '/user/u-2',
    gathering: '/club/1/gathering/g-1',
  },
];

const SCORES: Score[] = [
  {
    id: 's-1',
    alpha: 100,
    charlie: 20,
    delta: 0,
    mike: 0,
    noShoot: 0,
    user: '/user/u-1',
    gathering: '/club/1/gathering/g-1',
  },
  {
    id: 's-2',
    alpha: 90,
    charlie: 25,
    delta: 4,
    mike: 1,
    noShoot: 0,
    user: '/user/u-2',
    gathering: '/club/1/gathering/g-1',
  },
];

describe('leaderboard helpers', () => {
  it('decodes category bitmasks accurately', () => {
    expect(decodeCategories(0)).toEqual([]);
    expect(decodeCategories((1 << 1) | (1 << 3))).toEqual(['Senior', 'Lady']);
  });

  it('computes Major and Minor USPSA points and Alpha accuracy', () => {
    // Minor: 100*5 + 20*3 = 560
    expect(computePoints(SCORES[0], 'MINOR')).toBe(560);
    // Major: 90*5 + 25*4 + 4*2 - 1*10 = 450 + 100 + 8 - 10 = 548
    expect(computePoints(SCORES[1], 'MAJOR')).toBe(548);
    expect(computeAlphaPercent(SCORES[0])).toBe(83.3);
  });

  it('ranks overall, re-ranks within filters, and supports column sorting', () => {
    const overall = buildLeaderboard(
      SCORES,
      REGISTRATIONS,
      SHOOTERS,
      { search: '', division: null, classification: null, categoryBit: null },
      'points',
      'desc',
    );

    expect(overall.map((r) => ({ rank: r.rank, name: r.shooterName, points: r.points }))).toEqual([
      { rank: 1, name: 'Sarah Chen', points: 560 },
      { rank: 2, name: 'Marcus Vega', points: 548 },
    ]);
    expect(overall[0].percentOfLeader).toBe(100);
    expect(overall[1].percentOfLeader).toBe(97.9);
    expect(overall[0].categories).toEqual(['Lady']);

    const militaryOnly = buildLeaderboard(
      SCORES,
      REGISTRATIONS,
      SHOOTERS,
      { search: '', division: null, classification: null, categoryBit: 1 << 5 },
      'points',
      'desc',
    );
    expect(militaryOnly).toHaveLength(1);
    expect(militaryOnly[0].rank).toBe(1);
    expect(militaryOnly[0].percentOfLeader).toBe(100);

    const byName = buildLeaderboard(
      SCORES,
      REGISTRATIONS,
      SHOOTERS,
      { search: '', division: null, classification: null, categoryBit: null },
      'shooter',
      'asc',
    );
    expect(byName.map((r) => r.shooterName)).toEqual(['Marcus Vega', 'Sarah Chen']);
  });

  it('uses public alias on leaderboard rows when useAliasPublicly is enabled', () => {
    const aliasedShooters: UserPublicProfile[] = [
      { ...SHOOTERS[0], displayAlias: 'Sarah C.', useAliasPublicly: true },
      SHOOTERS[1],
    ];
    const rows = buildLeaderboard(
      SCORES,
      REGISTRATIONS,
      aliasedShooters,
      { search: '', division: null, classification: null, categoryBit: null },
      'points',
      'desc',
    );
    expect(rows[0].shooterName).toBe('Sarah C.');
    expect(rows[1].shooterName).toBe('Marcus Vega');
  });
});
