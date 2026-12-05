import { fromApiDate, toApiDate } from './api-date';

describe('api dates', () => {
  it('sends a calendar day as midnight UTC', () => {
    expect(toApiDate('2026-12-05')).toBe('2026-12-05T00:00:00Z');
  });

  it('reads the UTC calendar day back, whatever offset the API writes', () => {
    expect(fromApiDate('2026-12-05T00:00:00+00:00')).toBe('2026-12-05');
    expect(fromApiDate('2026-12-05T00:00:00Z')).toBe('2026-12-05');
    expect(fromApiDate('2026-12-04T18:00:00-06:00')).toBe('2026-12-05');
  });

  it('round-trips', () => {
    expect(fromApiDate(toApiDate('2027-01-31'))).toBe('2027-01-31');
  });

  it('gives an empty value for something unparseable', () => {
    expect(fromApiDate('not a date')).toBe('');
  });
});
