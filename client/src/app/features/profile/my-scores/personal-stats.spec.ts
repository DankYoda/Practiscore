import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { Score } from '../../../models/score';
import { computePersonalStats, summarizeMatchScore } from './personal-stats';

const G1: Gathering = {
  id: 'g-1',
  address: '4800 Range Rd',
  city: 'Austin',
  state: 'TX',
  country: 'US',
  description: 'November USPSA Club Match',
  openDate: '2026-11-01T00:00:00Z',
  closeDate: '2026-11-13T00:00:00Z',
  startDate: '2026-11-14T00:00:00Z',
  endDate: '2026-11-14T00:00:00Z',
  price: 25,
  waiver: '',
  eventType: 'match',
  matchType: 'USPSA',
  club: '/club/c-1',
};

const G2: Gathering = {
  ...G1,
  id: 'g-2',
  description: 'December USPSA Club Match',
  startDate: '2026-12-19T00:00:00Z',
  endDate: '2026-12-19T00:00:00Z',
};

const REG_ME: Registration = {
  id: 'r-1',
  division: 'Carry Optics',
  classification: 'A',
  powerFactor: 'MINOR',
  memberNumber: 'A128490',
  category: 0,
  user: '/user/u-1',
  gathering: '/club/c-1/gathering/g-1',
};

const REG_OTHER: Registration = {
  id: 'r-2',
  division: 'Limited',
  classification: 'M',
  powerFactor: 'MAJOR',
  memberNumber: 'TY99999',
  category: 0,
  user: '/user/u-2',
  gathering: '/club/c-1/gathering/g-1',
};

const SCORE_ME_1: Score = {
  id: 's-1',
  alpha: 80,
  charlie: 16,
  delta: 4,
  mike: 0,
  noShoot: 0,
  user: '/user/u-1',
  gathering: '/club/c-1/gathering/g-1',
};

const SCORE_OTHER_1: Score = {
  id: 's-2',
  alpha: 90,
  charlie: 10,
  delta: 0,
  mike: 0,
  noShoot: 0,
  user: '/user/u-2',
  gathering: '/club/c-1/gathering/g-1',
};

const SCORE_ME_2: Score = {
  id: 's-3',
  alpha: 90,
  charlie: 8,
  delta: 0,
  mike: 2,
  noShoot: 1,
  user: '/user/u-1',
  gathering: '/club/c-1/gathering/g-2',
};

describe('personal-stats helpers', () => {
  it('computes match rank, percent of leader, and aggregated career stats', () => {
    const m1 = summarizeMatchScore(
      'g-1',
      G1,
      REG_ME,
      'u-1',
      [SCORE_ME_1],
      [SCORE_ME_1, SCORE_OTHER_1],
      [REG_ME, REG_OTHER],
    );
    expect(m1.points).toBe(452); // 80*5 + 16*3 + 4*1
    expect(m1.alphaPercent).toBe(80);
    expect(m1.rank).toBe(2);
    expect(m1.totalCompetitors).toBe(2);
    expect(m1.percentOfLeader).toBe(92.2); // 452 / (90*5 + 10*4 = 490)

    const m2 = summarizeMatchScore('g-2', G2, REG_ME, 'u-1', [SCORE_ME_2], [SCORE_ME_2], [REG_ME]);
    expect(m2.rank).toBe(1);
    expect(m2.totalCompetitors).toBe(1);
    expect(m2.penalties).toBe(3);

    const stats = computePersonalStats([m2, m1]);
    expect(stats.matchesScored).toBe(2);
    expect(stats.totalShots).toBe(200);
    expect(stats.overallAlphaPercent).toBe(85);
    expect(stats.bestAlphaPercent).toBe(90);
    expect(stats.avgPenaltiesPerMatch).toBe(1.5);
    expect(stats.bestFinish).toEqual({
      rank: 1,
      total: 1,
      matchName: 'December USPSA Club Match',
    });
    expect(stats.trend.map((t) => t.gatheringId)).toEqual(['g-1', 'g-2']);
  });
});
