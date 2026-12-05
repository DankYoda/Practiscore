import { relationId } from '../../core/api/json-ld';
import { Registration } from '../../models/registration';
import { Score } from '../../models/score';
import { UserPublicProfile } from '../../models/user';
import { publicShooterName } from '../shooters/shooter-display';

export interface CategoryOption {
  bit: number;
  label: string;
}

/** Matches App\Model\Enum\Category on the server. */
export const SHOOTER_CATEGORIES: readonly CategoryOption[] = [
  { bit: 1 << 0, label: 'Junior' },
  { bit: 1 << 1, label: 'Senior' },
  { bit: 1 << 2, label: 'Super Senior' },
  { bit: 1 << 3, label: 'Lady' },
  { bit: 1 << 4, label: 'Law Enforcement' },
  { bit: 1 << 5, label: 'Military' },
  { bit: 1 << 6, label: 'Foreign' },
  { bit: 1 << 7, label: 'Distinguished' },
  { bit: 1 << 8, label: 'Youth' },
];

export type LeaderboardSortKey = 'points' | 'alphaPercent' | 'alpha' | 'penalties' | 'shooter';
export type SortDirection = 'asc' | 'desc';

export interface LeaderboardFilters {
  search: string;
  division: string | null;
  classification: string | null;
  categoryBit: number | null;
}

export interface LeaderboardRow {
  rank: number;
  score: Score;
  userId: string;
  shooterName: string;
  division: string | null;
  classification: string | null;
  powerFactor: string | null;
  categoryMask: number;
  categories: string[];
  points: number;
  percentOfLeader: number;
  alphaPercent: number;
  penalties: number;
}

export function decodeCategories(mask: number): string[] {
  if (!mask) return [];
  return SHOOTER_CATEGORIES.filter((c) => (mask & c.bit) !== 0).map((c) => c.label);
}

/** Computes USPSA-style total match points (Major: A=5 C=4 D=2; Minor: A=5 C=3 D=1; M/NS=-10). */
export function computePoints(score: Score, powerFactor: string | null): number {
  const major = powerFactor?.toUpperCase() === 'MAJOR';
  const charliePts = major ? 4 : 3;
  const deltaPts = major ? 2 : 1;
  const raw =
    score.alpha * 5 +
    score.charlie * charliePts +
    score.delta * deltaPts -
    score.mike * 10 -
    score.noShoot * 10;
  return Math.max(0, raw);
}

export function computeAlphaPercent(score: Score): number {
  const shots = score.alpha + score.charlie + score.delta + score.mike;
  if (shots <= 0) return 0;
  return Math.round((score.alpha / shots) * 1000) / 10;
}

/** Builds a filtered, ranked, and sorted leaderboard from scores, registrations, and public profiles. */
export function buildLeaderboard(
  scores: readonly Score[],
  registrations: readonly Registration[],
  shooters: readonly UserPublicProfile[],
  filters: LeaderboardFilters,
  sortKey: LeaderboardSortKey = 'points',
  sortDir: SortDirection = 'desc',
): LeaderboardRow[] {
  const regByUser = new Map<string, Registration>();
  for (const reg of registrations) {
    const uid = relationId(reg.user);
    if (uid) regByUser.set(uid, reg);
  }

  const nameByUser = new Map<string, string>();
  for (const s of shooters) {
    nameByUser.set(s.id, publicShooterName(s));
  }

  const search = filters.search.trim().toLowerCase();

  const rows: LeaderboardRow[] = scores
    .map((score) => {
      const userId = relationId(score.user) ?? '';
      const reg = regByUser.get(userId);
      const powerFactor = reg?.powerFactor ?? null;
      const categoryMask = reg?.category ?? 0;
      const shooterName = nameByUser.get(userId) || userId;
      return {
        rank: 0,
        score,
        userId,
        shooterName,
        division: reg?.division ?? null,
        classification: reg?.classification ?? null,
        powerFactor,
        categoryMask,
        categories: decodeCategories(categoryMask),
        points: computePoints(score, powerFactor),
        percentOfLeader: 0,
        alphaPercent: computeAlphaPercent(score),
        penalties: score.mike + score.noShoot,
      };
    })
    .filter((row) => {
      if (filters.division && row.division !== filters.division) return false;
      if (filters.classification && row.classification !== filters.classification) return false;
      if (filters.categoryBit !== null && (row.categoryMask & filters.categoryBit) === 0) {
        return false;
      }
      if (search && !row.shooterName.toLowerCase().includes(search)) return false;
      return true;
    });

  // Compute rank and percent-of-leader based on points within the filtered pool.
  const ranked = [...rows].sort(
    (a, b) =>
      b.points - a.points ||
      b.alphaPercent - a.alphaPercent ||
      a.penalties - b.penalties ||
      a.shooterName.localeCompare(b.shooterName),
  );

  const leaderPoints = ranked[0]?.points ?? 0;
  ranked.forEach((row, idx) => {
    row.rank = idx + 1;
    row.percentOfLeader =
      leaderPoints > 0 ? Math.round((row.points / leaderPoints) * 1000) / 10 : 0;
  });

  // Apply requested column sort.
  const mult = sortDir === 'asc' ? 1 : -1;
  return [...ranked].sort((a, b) => {
    switch (sortKey) {
      case 'shooter':
        return mult * a.shooterName.localeCompare(b.shooterName);
      case 'alphaPercent':
        return mult * (a.alphaPercent - b.alphaPercent) || a.rank - b.rank;
      case 'alpha':
        return mult * (a.score.alpha - b.score.alpha) || a.rank - b.rank;
      case 'penalties':
        return mult * (a.penalties - b.penalties) || a.rank - b.rank;
      case 'points':
      default:
        return mult * (a.points - b.points) || a.rank - b.rank;
    }
  });
}
