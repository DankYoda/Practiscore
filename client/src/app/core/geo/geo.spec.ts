import { formatDistance, hasCoords, haversineMiles } from './geo';

describe('geo helpers', () => {
  it('validates coordinate pairs', () => {
    expect(hasCoords({ latitude: 30.2145, longitude: -97.7681 })).toBe(true);
    expect(hasCoords({ latitude: null, longitude: -97.7681 })).toBe(false);
    expect(hasCoords({ latitude: 95, longitude: 0 })).toBe(false);
    expect(hasCoords(null)).toBe(false);
  });

  it('computes accurate great-circle distance in miles', () => {
    const austin = { latitude: 30.2672, longitude: -97.7431 };
    const denver = { latitude: 39.7392, longitude: -104.9903 };

    expect(haversineMiles(austin, austin)).toBe(0);
    const miles = haversineMiles(austin, denver);
    expect(miles).toBeGreaterThan(760);
    expect(miles).toBeLessThan(790);
  });

  it('formats distance labels cleanly', () => {
    expect(formatDistance(0.3)).toBe('< 1 mi');
    expect(formatDistance(4.26)).toBe('4.3 mi');
    expect(formatDistance(42.7)).toBe('43 mi');
    expect(formatDistance(null)).toBeNull();
  });
});
