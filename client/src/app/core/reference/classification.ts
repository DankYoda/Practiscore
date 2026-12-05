import { Pipe, PipeTransform } from '@angular/core';
import { Classification } from '../../models/match-reference';

/**
 * Full names for classification codes. Steel Challenge codes carry an "SC-" prefix in the
 * database (a code can belong to only one match type) and share USPSA's names.
 */
export const CLASSIFICATION_TITLES: Record<string, string> = {
  GM: 'Grand Master',
  M: 'Master',
  A: 'A',
  B: 'B',
  C: 'C',
  D: 'D',
  U: 'Unclassified',
  DM: 'Distinguished Master',
  MA: 'Master',
  EX: 'Expert',
  SS: 'Sharpshooter',
  MM: 'Marksman',
  NV: 'Novice',
  UN: 'Unclassified',
};

/** "SC-GM" -> "GM"; other codes unchanged. */
export function classificationCode(name: string): string {
  return name.startsWith('SC-') ? name.slice(3) : name;
}

/** The full name, e.g. "GM" -> "Grand Master", "SC-M" -> "Master". Unknown codes are returned as is. */
export function classificationTitle(name: string): string {
  return CLASSIFICATION_TITLES[classificationCode(name)] ?? name;
}

/** For display: "Grand Master (GM)", "Master (M)", "A", "Unclassified (U)". */
export function classificationLabel(name: string): string {
  const code = classificationCode(name);
  const title = classificationTitle(name);
  return title === code || title === name ? title : `${title} (${code})`;
}

/** Best first: ordinal 1 (e.g. GM) down to Unclassified. */
export function byRank(a: Classification, b: Classification): number {
  return a.ordinal - b.ordinal;
}

/** `{{ 'GM' | classificationLabel }}` -> "Grand Master (GM)". */
@Pipe({ name: 'classificationLabel' })
export class ClassificationLabelPipe implements PipeTransform {
  transform(name: string | null | undefined): string {
    return name ? classificationLabel(name) : '';
  }
}
