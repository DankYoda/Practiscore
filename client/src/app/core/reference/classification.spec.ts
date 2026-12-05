import { Classification } from '../../models/match-reference';
import { byRank, classificationLabel, classificationTitle } from './classification';

describe('classification names', () => {
  it('labels the USPSA classes with full names and codes', () => {
    expect(['GM', 'M', 'A', 'B', 'C', 'D', 'U'].map(classificationLabel)).toEqual([
      'Grand Master (GM)',
      'Master (M)',
      'A',
      'B',
      'C',
      'D',
      'Unclassified (U)',
    ]);
  });

  it('drops the Steel Challenge prefix from the label', () => {
    expect(classificationLabel('SC-GM')).toBe('Grand Master (GM)');
    expect(classificationLabel('SC-B')).toBe('B');
    expect(classificationTitle('SC-U')).toBe('Unclassified');
  });

  it('names the IDPA classes', () => {
    expect(classificationLabel('DM')).toBe('Distinguished Master (DM)');
    expect(classificationLabel('UN')).toBe('Unclassified (UN)');
  });

  it('leaves unknown codes alone', () => {
    expect(classificationLabel('XYZ')).toBe('XYZ');
  });

  it('sorts best first', () => {
    const c = (name: string, ordinal: number) =>
      ({ name, ordinal, matchType: '' }) as Classification;
    const sorted = [c('A', 3), c('U', 7), c('GM', 1), c('M', 2)].sort(byRank).map((x) => x.name);
    expect(sorted).toEqual(['GM', 'M', 'A', 'U']);
  });
});
