import { publicShooterInitials, publicShooterName } from './shooter-display';

describe('shooter-display helpers', () => {
  it('shows full name by default when alias mode is disabled', () => {
    const shooter = {
      firstName: 'Alex',
      lastName: 'Miller',
      username: 'alex_miller',
      displayAlias: 'Apex',
      useAliasPublicly: false,
    };

    expect(publicShooterName(shooter)).toBe('Alex Miller');
    expect(publicShooterInitials(shooter)).toBe('AM');
  });

  it('shows displayAlias and alias initials when alias mode is enabled', () => {
    const shooter = {
      firstName: 'Elena',
      lastName: 'Brooks',
      username: 'elena_brooks',
      displayAlias: 'Steel Fox',
      useAliasPublicly: true,
    };

    expect(publicShooterName(shooter)).toBe('Steel Fox');
    expect(publicShooterInitials(shooter)).toBe('SF');
  });

  it('falls back to @username when alias mode is enabled with a blank alias', () => {
    const shooter = {
      firstName: 'Elena',
      lastName: 'Brooks',
      username: 'elena_brooks',
      displayAlias: '   ',
      useAliasPublicly: true,
    };

    expect(publicShooterName(shooter)).toBe('@elena_brooks');
    expect(publicShooterInitials(shooter)).toBe('EL');
  });
});
