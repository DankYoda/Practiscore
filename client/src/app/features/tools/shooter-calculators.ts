export type PowerFactorRating = 'MAJOR' | 'MINOR' | 'SUB_MINOR';

export interface PowerFactorResult {
  bulletWeightGrains: number;
  avgVelocityFps: number;
  minVelocityFps: number;
  maxVelocityFps: number;
  extremeSpreadFps: number;
  powerFactor: number;
  rating: PowerFactorRating;
  marginToMinor: number;
  marginToMajor: number;
  minFpsForMinor: number;
  minFpsForMajor: number;
  safeFpsForMinor: number;
  safeFpsForMajor: number;
}

export interface HitFactorInput {
  alpha: number;
  charlie: number;
  delta: number;
  mike: number;
  noShoot: number;
  procedurals: number;
  timeSeconds: number;
  powerFactor: 'MAJOR' | 'MINOR';
  highHitFactor?: number | null;
  stageMaxPoints?: number | null;
}

export interface HitFactorResult {
  rawPoints: number;
  penaltyPoints: number;
  netPoints: number;
  totalShots: number;
  alphaPercent: number;
  hitFactor: number;
  stagePercent: number | null;
  stagePoints: number | null;
  charlieTimeCost: number | null;
  deltaTimeCost: number | null;
  mikeTimeCost: number | null;
  cleanRunHitFactor: number;
  cleanRunTimeBudget: number | null;
}

export interface ClassifierSimulationResult {
  validCount: number;
  countedCount: number;
  countedIndices: number[];
  averagePercent: number;
  classification: 'GM' | 'M' | 'A' | 'B' | 'C' | 'D' | 'U';
  nextClassification: 'GM' | 'M' | 'A' | 'B' | 'C' | null;
  nextThreshold: number | null;
  requiredNextScore: number | null;
}

function round(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function calculatePowerFactor(
  bulletWeightGrains: number,
  velocitiesFps: readonly number[],
): PowerFactorResult | null {
  const validVelocities = velocitiesFps.filter((v) => Number.isFinite(v) && v > 0);
  if (!Number.isFinite(bulletWeightGrains) || bulletWeightGrains <= 0 || validVelocities.length === 0) {
    return null;
  }

  const avgVelocityFps =
    validVelocities.reduce((sum, v) => sum + v, 0) / validVelocities.length;
  const minVelocityFps = Math.min(...validVelocities);
  const maxVelocityFps = Math.max(...validVelocities);
  const extremeSpreadFps = round(maxVelocityFps - minVelocityFps, 1);

  const powerFactor = round((bulletWeightGrains * avgVelocityFps) / 1000, 1);
  const rating: PowerFactorRating =
    powerFactor >= 165 ? 'MAJOR' : powerFactor >= 125 ? 'MINOR' : 'SUB_MINOR';

  return {
    bulletWeightGrains,
    avgVelocityFps: round(avgVelocityFps, 1),
    minVelocityFps: round(minVelocityFps, 1),
    maxVelocityFps: round(maxVelocityFps, 1),
    extremeSpreadFps,
    powerFactor,
    rating,
    marginToMinor: round(powerFactor - 125, 1),
    marginToMajor: round(powerFactor - 165, 1),
    minFpsForMinor: Math.ceil(125000 / bulletWeightGrains),
    minFpsForMajor: Math.ceil(165000 / bulletWeightGrains),
    safeFpsForMinor: Math.ceil(130000 / bulletWeightGrains),
    safeFpsForMajor: Math.ceil(170000 / bulletWeightGrains),
  };
}

export function calculateHitFactor(input: HitFactorInput): HitFactorResult | null {
  if (!Number.isFinite(input.timeSeconds) || input.timeSeconds <= 0) {
    return null;
  }
  const alpha = Math.max(0, Math.floor(input.alpha || 0));
  const charlie = Math.max(0, Math.floor(input.charlie || 0));
  const delta = Math.max(0, Math.floor(input.delta || 0));
  const mike = Math.max(0, Math.floor(input.mike || 0));
  const noShoot = Math.max(0, Math.floor(input.noShoot || 0));
  const procedurals = Math.max(0, Math.floor(input.procedurals || 0));

  const isMajor = input.powerFactor === 'MAJOR';
  const cPts = isMajor ? 4 : 3;
  const dPts = isMajor ? 2 : 1;

  const rawPoints = alpha * 5 + charlie * cPts + delta * dPts;
  const penaltyPoints = (mike + noShoot + procedurals) * 10;
  const netPoints = Math.max(0, rawPoints - penaltyPoints);
  const totalShots = alpha + charlie + delta + mike;
  const alphaPercent = totalShots > 0 ? round((alpha / totalShots) * 100, 1) : 0;
  const hitFactor = round(netPoints / input.timeSeconds, 4);

  const hhf =
    input.highHitFactor && Number.isFinite(input.highHitFactor) && input.highHitFactor > 0
      ? input.highHitFactor
      : null;
  const stagePercent = hhf ? round(Math.min(100, (hitFactor / hhf) * 100), 2) : null;
  const stageMax =
    input.stageMaxPoints && Number.isFinite(input.stageMaxPoints) && input.stageMaxPoints > 0
      ? input.stageMaxPoints
      : null;
  const stagePoints =
    stagePercent !== null && stageMax !== null ? round((stagePercent / 100) * stageMax, 2) : null;

  const charlieLoss = 5 - cPts; // 1 Major, 2 Minor
  const deltaLoss = 5 - dPts; // 3 Major, 4 Minor
  const mikeLoss = 15; // 5 missed Alpha pts + 10 penalty

  const charlieTimeCost = hitFactor > 0 ? round(charlieLoss / hitFactor, 2) : null;
  const deltaTimeCost = hitFactor > 0 ? round(deltaLoss / hitFactor, 2) : null;
  const mikeTimeCost = hitFactor > 0 ? round(mikeLoss / hitFactor, 2) : null;

  // Clean run: convert Mikes to Alphas and remove No-Shoots & Procedurals
  const cleanPoints = rawPoints + mike * 5;
  const cleanRunHitFactor = round(cleanPoints / input.timeSeconds, 4);
  const cleanRunTimeBudget =
    hitFactor > 0 && cleanPoints > netPoints
      ? round(cleanPoints / hitFactor - input.timeSeconds, 2)
      : null;

  return {
    rawPoints,
    penaltyPoints,
    netPoints,
    totalShots,
    alphaPercent,
    hitFactor,
    stagePercent,
    stagePoints,
    charlieTimeCost,
    deltaTimeCost,
    mikeTimeCost,
    cleanRunHitFactor,
    cleanRunTimeBudget,
  };
}

export function uspsaClassFromPercent(
  percent: number,
  validCount: number,
): 'GM' | 'M' | 'A' | 'B' | 'C' | 'D' | 'U' {
  if (validCount < 4) return 'U';
  if (percent >= 95) return 'GM';
  if (percent >= 85) return 'M';
  if (percent >= 75) return 'A';
  if (percent >= 60) return 'B';
  if (percent >= 40) return 'C';
  return 'D';
}

const NEXT_CLASS_MAP: Record<
  'GM' | 'M' | 'A' | 'B' | 'C' | 'D' | 'U',
  { next: 'GM' | 'M' | 'A' | 'B' | 'C' | null; threshold: number | null }
> = {
  U: { next: 'C', threshold: 40 },
  D: { next: 'C', threshold: 40 },
  C: { next: 'B', threshold: 60 },
  B: { next: 'A', threshold: 75 },
  A: { next: 'M', threshold: 85 },
  M: { next: 'GM', threshold: 95 },
  GM: { next: null, threshold: null },
};

function bestCountFor(total: number): number {
  if (total >= 8) return 6;
  if (total >= 6) return 5;
  return total;
}

/**
 * Evaluates a shooter's most recent USPSA classifier percentages (newest first or oldest first;
 * uses up to the 8 most recent entries, counting best 6 of 8 / best 5 of 6-7 / all of 4-5).
 */
export function simulateUspsaClassification(
  recentScoresNewestFirst: readonly number[],
): ClassifierSimulationResult {
  const window = recentScoresNewestFirst
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 100)
    .slice(0, 8);

  const validCount = window.length;
  if (validCount === 0) {
    return {
      validCount: 0,
      countedCount: 0,
      countedIndices: [],
      averagePercent: 0,
      classification: 'U',
      nextClassification: 'C',
      nextThreshold: 40,
      requiredNextScore: null,
    };
  }

  const keep = bestCountFor(validCount);
  const indexed = window.map((score, idx) => ({ score, idx }));
  const top = [...indexed].sort((a, b) => b.score - a.score || a.idx - b.idx).slice(0, keep);
  const countedIndices = top.map((t) => t.idx).sort((a, b) => a - b);
  const averagePercent = round(top.reduce((sum, t) => sum + t.score, 0) / top.length, 2);
  const classification = uspsaClassFromPercent(averagePercent, validCount);
  const { next: nextClassification, threshold: nextThreshold } = NEXT_CLASS_MAP[classification];

  let requiredNextScore: number | null = null;
  if (nextThreshold !== null && validCount >= 3) {
    // Next run pushes oldest out if we already have 8
    const remaining = window.slice(0, 7);
    const nextTotal = remaining.length + 1;
    const nextKeep = bestCountFor(nextTotal);
    const bestExisting = [...remaining].sort((a, b) => b - a).slice(0, nextKeep - 1);
    const sumExisting = bestExisting.reduce((s, v) => s + v, 0);
    const needed = round(nextThreshold * nextKeep - sumExisting, 2);
    requiredNextScore = needed <= 100 ? Math.max(0, needed) : null;
  }

  return {
    validCount,
    countedCount: top.length,
    countedIndices,
    averagePercent,
    classification,
    nextClassification,
    nextThreshold,
    requiredNextScore,
  };
}
