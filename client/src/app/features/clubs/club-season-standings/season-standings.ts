import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { Score } from '../../../models/score';
import { UserPublicProfile } from '../../../models/user';
import { buildLeaderboard } from '../../scores/leaderboard';

export interface ClubMatchData {
  gathering: Gathering;
  scores: Score[];
  registrations: Registration[];
}

export interface SeasonStandingsFilters {
  year: number | null;
  matchType: string | null;
  division: string | null;
  bestN: number | null; // null = count all matches
}

export interface ShooterMatchStandingEntry {
  gatheringId: string;
  matchName: string;
  date: string;
  percentOfLeader: number;
  rank: number;
  alphaPercent: number;
  division: string | null;
}

export interface SeasonStandingRow {
  rank: number;
  userId: string;
  shooterName: string;
  primaryDivision: string | null;
  matchesShot: number;
  matchesCounted: number;
  seriesPoints: number;
  percentOfSeriesLeader: number;
  avgPercent: number;
  avgAlphaPercent: number;
  wins: number;
  matchResults: ShooterMatchStandingEntry[];
}

export interface SeasonStandingsResult {
  scoredMatchCount: number;
  rows: SeasonStandingRow[];
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function extractSeasonYear(isoDate: string): number | null {
  const year = Number(isoDate.slice(0, 4));
  return Number.isFinite(year) && year > 1900 ? year : null;
}

export function availableSeasonYears(matches: readonly ClubMatchData[]): number[] {
  const years = new Set<number>();
  for (const m of matches) {
    if (m.scores.length === 0) continue;
    const y = extractSeasonYear(m.gathering.startDate);
    if (y !== null) years.add(y);
  }
  return Array.from(years).sort((a, b) => b - a);
}

export function buildSeasonStandings(
  matches: readonly ClubMatchData[],
  shooters: readonly UserPublicProfile[],
  filters: SeasonStandingsFilters,
): SeasonStandingsResult {
  const eligibleMatches = matches.filter((m) => {
    if (m.scores.length === 0) return false;
    if (filters.year !== null && extractSeasonYear(m.gathering.startDate) !== filters.year) {
      return false;
    }
    if (filters.matchType && m.gathering.matchType !== filters.matchType) {
      return false;
    }
    return true;
  });

  const byUser = new Map<
    string,
    {
      shooterName: string;
      divisions: Map<string, number>;
      results: ShooterMatchStandingEntry[];
    }
  >();

  let scoredMatchCount = 0;

  for (const m of eligibleMatches) {
    const lb = buildLeaderboard(
      m.scores,
      m.registrations,
      shooters,
      {
        search: '',
        division: filters.division,
        classification: null,
        categoryBit: null,
      },
      'points',
      'desc',
    );
    if (lb.length === 0) continue;
    scoredMatchCount++;

    for (const row of lb) {
      let acc = byUser.get(row.userId);
      if (!acc) {
        acc = {
          shooterName: row.shooterName,
          divisions: new Map<string, number>(),
          results: [],
        };
        byUser.set(row.userId, acc);
      }
      if (row.division) {
        acc.divisions.set(row.division, (acc.divisions.get(row.division) ?? 0) + 1);
      }
      acc.results.push({
        gatheringId: m.gathering.id,
        matchName: m.gathering.description,
        date: m.gathering.startDate,
        percentOfLeader: row.percentOfLeader,
        rank: row.rank,
        alphaPercent: row.alphaPercent,
        division: row.division,
      });
    }
  }

  const rows: SeasonStandingRow[] = Array.from(byUser.entries()).map(([userId, acc]) => {
    const sortedByPct = [...acc.results].sort((a, b) => b.percentOfLeader - a.percentOfLeader);
    const counted =
      filters.bestN !== null && filters.bestN > 0
        ? sortedByPct.slice(0, filters.bestN)
        : sortedByPct;

    const seriesPoints = round1(counted.reduce((sum, r) => sum + r.percentOfLeader, 0));
    const avgPercent = round1(
      acc.results.reduce((sum, r) => sum + r.percentOfLeader, 0) / acc.results.length,
    );
    const avgAlphaPercent = round1(
      acc.results.reduce((sum, r) => sum + r.alphaPercent, 0) / acc.results.length,
    );
    const wins = acc.results.filter((r) => r.rank === 1).length;

    let primaryDivision: string | null = filters.division;
    if (!primaryDivision && acc.divisions.size > 0) {
      primaryDivision = Array.from(acc.divisions.entries()).sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
      )[0][0];
    }

    return {
      rank: 0,
      userId,
      shooterName: acc.shooterName,
      primaryDivision,
      matchesShot: acc.results.length,
      matchesCounted: counted.length,
      seriesPoints,
      percentOfSeriesLeader: 0,
      avgPercent,
      avgAlphaPercent,
      wins,
      matchResults: [...acc.results].sort((a, b) => b.date.localeCompare(a.date)),
    };
  });

  rows.sort(
    (a, b) =>
      b.seriesPoints - a.seriesPoints ||
      b.avgPercent - a.avgPercent ||
      b.wins - a.wins ||
      b.avgAlphaPercent - a.avgAlphaPercent ||
      a.shooterName.localeCompare(b.shooterName),
  );

  const leaderPoints = rows[0]?.seriesPoints ?? 0;
  rows.forEach((row, idx) => {
    row.rank = idx + 1;
    row.percentOfSeriesLeader =
      leaderPoints > 0 ? round1((row.seriesPoints / leaderPoints) * 100) : 0;
  });

  return { scoredMatchCount, rows };
}
