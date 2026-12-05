import { ShooterClassification } from '../../models/user';
import {
  classificationBadgeTone,
  findMatchingClassification,
  groupClassificationsByMatchType,
  removeClassification,
  upsertClassification,
} from './classification-card.helpers';

const SAMPLE: ShooterClassification[] = [
  {
    matchType: 'USPSA',
    division: 'Limited Optics',
    classification: 'B',
    memberNumber: 'A128490',
    powerFactor: 'MINOR',
  },
  {
    matchType: 'Steel Challenge',
    division: 'RFPO',
    classification: 'M',
    memberNumber: 'A128490',
  },
  {
    matchType: 'USPSA',
    division: 'Carry Optics',
    classification: 'A',
    memberNumber: 'A128490',
    powerFactor: 'MINOR',
  },
];

describe('classification-card helpers', () => {
  it('assigns expected badge tones for classification codes', () => {
    expect(classificationBadgeTone('GM')).toBe('purple');
    expect(classificationBadgeTone('M')).toBe('blue');
    expect(classificationBadgeTone('A')).toBe('green');
    expect(classificationBadgeTone('B')).toBe('orange');
    expect(classificationBadgeTone('U')).toBe('neutral');
  });

  it('groups by matchType and sorts divisions alphabetically', () => {
    const groups = groupClassificationsByMatchType(SAMPLE);
    expect(groups.map((g) => g.matchType)).toEqual(['Steel Challenge', 'USPSA']);
    expect(groups[1].entries.map((e) => e.division)).toEqual(['Carry Optics', 'Limited Optics']);
  });

  it('matches by matchType and optional division', () => {
    expect(findMatchingClassification(SAMPLE, 'USPSA')?.division).toBe('Limited Optics');
    expect(findMatchingClassification(SAMPLE, 'USPSA', 'Carry Optics')?.classification).toBe('A');
    expect(findMatchingClassification(SAMPLE, 'IDPA')).toBeNull();
  });

  it('upserts existing (matchType, division) in place and removes cleanly', () => {
    const updated = upsertClassification(SAMPLE, {
      matchType: 'USPSA',
      division: 'Carry Optics',
      classification: 'M',
      memberNumber: 'A128490',
      powerFactor: 'MINOR',
    });
    expect(updated).toHaveLength(3);
    expect(findMatchingClassification(updated, 'USPSA', 'Carry Optics')?.classification).toBe('M');

    const removed = removeClassification(updated, updated[0]);
    expect(removed).toHaveLength(2);
    expect(findMatchingClassification(removed, 'USPSA', 'Limited Optics')).toBeNull();
  });
});
