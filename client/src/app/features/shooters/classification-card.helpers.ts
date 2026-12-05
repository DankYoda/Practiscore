import { ShooterClassification } from '../../models/user';

export type ClassificationBadgeTone = 'purple' | 'blue' | 'green' | 'orange' | 'neutral';

export interface ClassificationGroup {
  matchType: string;
  entries: ShooterClassification[];
}

export function classificationBadgeTone(classification: string): ClassificationBadgeTone {
  const code = classification.trim().toUpperCase();
  if (code === 'GM' || code === 'DM') return 'purple';
  if (code === 'M' || code === 'MA') return 'blue';
  if (code === 'A' || code === 'EX') return 'green';
  if (code === 'B' || code === 'SS') return 'orange';
  return 'neutral';
}

export function groupClassificationsByMatchType(
  entries: readonly ShooterClassification[] | undefined,
): ClassificationGroup[] {
  if (!entries || entries.length === 0) {
    return [];
  }
  const byType = new Map<string, ShooterClassification[]>();
  for (const entry of entries) {
    const list = byType.get(entry.matchType) ?? [];
    list.push(entry);
    byType.set(entry.matchType, list);
  }
  return Array.from(byType.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([matchType, list]) => ({
      matchType,
      entries: [...list].sort((a, b) => a.division.localeCompare(b.division)),
    }));
}

export function findMatchingClassification(
  entries: readonly ShooterClassification[] | undefined,
  matchType: string,
  division?: string | null,
): ShooterClassification | null {
  if (!entries || entries.length === 0) {
    return null;
  }
  const typeKey = matchType.trim().toLowerCase();
  const matchingType = entries.filter((e) => e.matchType.trim().toLowerCase() === typeKey);
  if (matchingType.length === 0) {
    return null;
  }
  if (division) {
    const divKey = division.trim().toLowerCase();
    return matchingType.find((e) => e.division.trim().toLowerCase() === divKey) ?? null;
  }
  return matchingType[0];
}

export function upsertClassification(
  entries: readonly ShooterClassification[],
  next: ShooterClassification,
): ShooterClassification[] {
  const typeKey = next.matchType.trim().toLowerCase();
  const divKey = next.division.trim().toLowerCase();
  const normalized: ShooterClassification = {
    matchType: next.matchType.trim(),
    division: next.division.trim(),
    classification: next.classification.trim(),
    ...(next.memberNumber?.trim() ? { memberNumber: next.memberNumber.trim() } : {}),
    ...(next.powerFactor ? { powerFactor: next.powerFactor } : {}),
  };

  const idx = entries.findIndex(
    (e) =>
      e.matchType.trim().toLowerCase() === typeKey &&
      e.division.trim().toLowerCase() === divKey,
  );
  if (idx === -1) {
    return [...entries, normalized];
  }
  return entries.map((e, i) => (i === idx ? normalized : e));
}

export function removeClassification(
  entries: readonly ShooterClassification[],
  target: ShooterClassification,
): ShooterClassification[] {
  const typeKey = target.matchType.trim().toLowerCase();
  const divKey = target.division.trim().toLowerCase();
  return entries.filter(
    (e) =>
      !(
        e.matchType.trim().toLowerCase() === typeKey &&
        e.division.trim().toLowerCase() === divKey
      ),
  );
}
