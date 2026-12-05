import {
  formatResultSummaryText,
  resultCardFilename,
  ShareableResultCardData,
} from './result-card-export';

const DATA: ShareableResultCardData = {
  shooterName: 'Alex Miller',
  matchName: 'November USPSA Club Match',
  matchType: 'USPSA',
  matchDate: '2026-11-14T00:00:00Z',
  location: 'Austin, TX',
  division: 'Carry Optics',
  classification: 'A',
  powerFactor: 'MINOR',
  rank: 1,
  totalCompetitors: 6,
  points: 560,
  percentOfLeader: 100,
  alphaPercent: 83.3,
  alpha: 100,
  charlie: 20,
  delta: 0,
  mike: 0,
  noShoot: 0,
};

describe('result-card-export helpers', () => {
  it('formats a clean shareable summary string', () => {
    const text = formatResultSummaryText(DATA);
    expect(text).toContain('November USPSA Club Match · USPSA');
    expect(text).toContain('Alex Miller | Carry Optics (A) | Minor');
    expect(text).toContain('#1 of 6 · 100.0% of leader · 560 pts · 83.3% Alpha');
    expect(text).toContain('Hits: 100A / 20C / 0D / 0M / 0NS');
  });

  it('builds a clean slugified PNG filename', () => {
    expect(resultCardFilename(DATA)).toBe(
      'match-result-november-uspsa-club-match-alex-miller.png',
    );
  });
});
