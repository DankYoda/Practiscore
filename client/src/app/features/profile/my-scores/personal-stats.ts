import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { Score } from '../../../models/score';
import { relationId } from '../../../core/api/json-ld';
import { computeAlphaPercent, computePoints } from '../../scores/leaderboard';

export interface MatchScoreSummary {
  gatheringId: string;
  gathering: Gathering | null;
  registration: Registration | null;
  scores: Score[];
  alpha: number;
  charlie: number;
  delta: number;
  mike: number;
  noShoot: number;
  totalShots: number;
  penalties: number;
  points: number;
  alphaPercent: number;
  rank: number | null;
  totalCompetitors: number | null;
  percentOfLeader: number | null;
}

export interface DivisionStatSummary {
  division: string;
  matches: number;
  avgAlphaPercent: number;
  bestAlphaPercent: number;
  totalPenalties: number;
}

export interface AlphaTrendPoint {
  gatheringId: string;
  label: string;
  date: string;
  alphaPercent: number;
  points: number;
}

export interface PersonalStatsSummary {
  matchesScored: number;
  totalShots: number;
  overallAlphaPercent: number;
  charliePercent: number;
  deltaPercent: number;
  mikePercent: number;
  totalPenalties: number;
  avgPenaltiesPerMatch: number;
  bestAlphaPercent: number;
  bestFinish: { rank: number; total: number; matchName: string } | null;
  hitBreakdown: {
    alpha: number;
    charlie: number;
    delta: number;
    mike: number;
    noShoot: number;
  };
  byDivision: DivisionStatSummary[];
  trend: AlphaTrendPoint[];
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function summarizeMatchScore(
  gatheringId: string,
  gathering: Gathering | null,
  registration: Registration | null,
  userId: string,
  userScores: readonly Score[],
  allGatheringScores?: readonly Score[],
  allGatheringRegistrations?: readonly Registration[],
): MatchScoreSummary {
  const totals = userScores.reduce(
    (acc, s) => ({
      alpha: acc.alpha + s.alpha,
      charlie: acc.charlie + s.charlie,
      delta: acc.delta + s.delta,
      mike: acc.mike + s.mike,
      noShoot: acc.noShoot + s.noShoot,
    }),
    { alpha: 0, charlie: 0, delta: 0, mike: 0, noShoot: 0 },
  );

  const syntheticScore: Score = {
    id: '',
    ...totals,
    user: `/user/${userId}`,
    gathering: gathering ? `/club/0/gathering/${gathering.id}` : '',
  };

  const totalShots = totals.alpha + totals.charlie + totals.delta + totals.mike;
  const penalties = totals.mike + totals.noShoot;
  const points =
    userScores.length > 0 ? computePoints(syntheticScore, registration?.powerFactor ?? null) : 0;
  const alphaPercent = userScores.length > 0 ? computeAlphaPercent(syntheticScore) : 0;

  let rank: number | null = null;
  let totalCompetitors: number | null = null;
  let percentOfLeader: number | null = null;

  if (userScores.length > 0 && allGatheringScores && allGatheringScores.length > 0) {
    const regByUser = new Map<string, Registration>();
    for (const reg of allGatheringRegistrations ?? []) {
      const uid = relationId(reg.user);
      if (uid) regByUser.set(uid, reg);
    }

    const pointsByUser = new Map<string, { points: number; alphaPct: number; penalties: number }>();
    const grouped = new Map<string, Score[]>();
    for (const sc of allGatheringScores) {
      const uid = relationId(sc.user);
      if (!uid) continue;
      const list = grouped.get(uid) ?? [];
      list.push(sc);
      grouped.set(uid, list);
    }

    for (const [uid, list] of grouped.entries()) {
      const sum = list.reduce(
        (acc, s) => ({
          id: '',
          alpha: acc.alpha + s.alpha,
          charlie: acc.charlie + s.charlie,
          delta: acc.delta + s.delta,
          mike: acc.mike + s.mike,
          noShoot: acc.noShoot + s.noShoot,
          user: `/user/${uid}`,
          gathering: '',
        }),
        { id: '', alpha: 0, charlie: 0, delta: 0, mike: 0, noShoot: 0, user: '', gathering: '' },
      );
      pointsByUser.set(uid, {
        points: computePoints(sum, regByUser.get(uid)?.powerFactor ?? null),
        alphaPct: computeAlphaPercent(sum),
        penalties: sum.mike + sum.noShoot,
      });
    }

    const ranked = Array.from(pointsByUser.entries()).sort(
      ([, a], [, b]) =>
        b.points - a.points || b.alphaPct - a.alphaPct || a.penalties - b.penalties,
    );

    const idx = ranked.findIndex(([uid]) => uid === userId);
    if (idx !== -1) {
      rank = idx + 1;
      totalCompetitors = ranked.length;
      const leaderPts = ranked[0][1].points;
      percentOfLeader = leaderPts > 0 ? round1((ranked[idx][1].points / leaderPts) * 100) : 0;
    }
  }

  return {
    gatheringId,
    gathering,
    registration,
    scores: [...userScores],
    ...totals,
    totalShots,
    penalties,
    points,
    alphaPercent,
    rank,
    totalCompetitors,
    percentOfLeader,
  };
}

export function computePersonalStats(matches: readonly MatchScoreSummary[]): PersonalStatsSummary {
  const scored = matches.filter((m) => m.scores.length > 0);
  if (scored.length === 0) {
    return {
      matchesScored: 0,
      totalShots: 0,
      overallAlphaPercent: 0,
      charliePercent: 0,
      deltaPercent: 0,
      mikePercent: 0,
      totalPenalties: 0,
      avgPenaltiesPerMatch: 0,
      bestAlphaPercent: 0,
      bestFinish: null,
      hitBreakdown: { alpha: 0, charlie: 0, delta: 0, mike: 0, noShoot: 0 },
      byDivision: [],
      trend: [],
    };
  }

  const hitBreakdown = scored.reduce(
    (acc, m) => ({
      alpha: acc.alpha + m.alpha,
      charlie: acc.charlie + m.charlie,
      delta: acc.delta + m.delta,
      mike: acc.mike + m.mike,
      noShoot: acc.noShoot + m.noShoot,
    }),
    { alpha: 0, charlie: 0, delta: 0, mike: 0, noShoot: 0 },
  );

  const totalShots =
    hitBreakdown.alpha + hitBreakdown.charlie + hitBreakdown.delta + hitBreakdown.mike;
  const totalPenalties = hitBreakdown.mike + hitBreakdown.noShoot;

  const overallAlphaPercent = totalShots > 0 ? round1((hitBreakdown.alpha / totalShots) * 100) : 0;
  const charliePercent = totalShots > 0 ? round1((hitBreakdown.charlie / totalShots) * 100) : 0;
  const deltaPercent = totalShots > 0 ? round1((hitBreakdown.delta / totalShots) * 100) : 0;
  const mikePercent = totalShots > 0 ? round1((hitBreakdown.mike / totalShots) * 100) : 0;

  const bestAlphaPercent = Math.max(...scored.map((m) => m.alphaPercent));

  let bestFinish: PersonalStatsSummary['bestFinish'] = null;
  for (const m of scored) {
    if (m.rank === null || m.totalCompetitors === null) continue;
    if (
      !bestFinish ||
      m.rank < bestFinish.rank ||
      (m.rank === bestFinish.rank && m.totalCompetitors > bestFinish.total)
    ) {
      bestFinish = {
        rank: m.rank,
        total: m.totalCompetitors,
        matchName: m.gathering?.description ?? `Match #${m.gatheringId}`,
      };
    }
  }

  const divMap = new Map<string, MatchScoreSummary[]>();
  for (const m of scored) {
    const div = m.registration?.division?.trim() || 'Unspecified';
    const list = divMap.get(div) ?? [];
    list.push(m);
    divMap.set(div, list);
  }

  const byDivision: DivisionStatSummary[] = Array.from(divMap.entries())
    .map(([division, list]) => {
      const avgAlpha = list.reduce((sum, m) => sum + m.alphaPercent, 0) / list.length;
      return {
        division,
        matches: list.length,
        avgAlphaPercent: round1(avgAlpha),
        bestAlphaPercent: Math.max(...list.map((m) => m.alphaPercent)),
        totalPenalties: list.reduce((sum, m) => sum + m.penalties, 0),
      };
    })
    .sort((a, b) => b.matches - a.matches || a.division.localeCompare(b.division));

  const trend: AlphaTrendPoint[] = [...scored]
    .sort((a, b) =>
      (a.gathering?.startDate ?? '').localeCompare(b.gathering?.startDate ?? ''),
    )
    .map((m) => ({
      gatheringId: m.gatheringId,
      label: m.gathering?.description ?? `Match #${m.gatheringId}`,
      date: m.gathering?.startDate ?? '',
      alphaPercent: m.alphaPercent,
      points: m.points,
    }));

  return {
    matchesScored: scored.length,
    totalShots,
    overallAlphaPercent,
    charliePercent,
    deltaPercent,
    mikePercent,
    totalPenalties,
    avgPenaltiesPerMatch: round1(totalPenalties / scored.length),
    bestAlphaPercent,
    bestFinish,
    hitBreakdown,
    byDivision,
    trend,
  };
}
