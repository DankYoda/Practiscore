export interface ShooterDisplaySubject {
  firstName: string;
  lastName: string;
  username: string;
  displayAlias?: string | null;
  useAliasPublicly?: boolean;
  publicDisplayName?: string;
}

/**
 * Resolves the name to display publicly on rosters, squad boards, leaderboards,
 * and shooter directories, respecting the shooter's alias preference.
 */
export function publicShooterName(shooter: ShooterDisplaySubject): string {
  if (shooter.useAliasPublicly) {
    const alias = shooter.displayAlias?.trim();
    return alias || `@${shooter.username}`;
  }
  const serverName = shooter.publicDisplayName?.trim();
  if (serverName) {
    return serverName;
  }
  const full = `${shooter.firstName} ${shooter.lastName}`.trim();
  return full || `@${shooter.username}`;
}

/**
 * Computes a 1-2 character avatar monogram from the shooter's public display name,
 * avoiding leaking hidden real-name initials when alias mode is enabled.
 */
export function publicShooterInitials(shooter: ShooterDisplaySubject): string {
  const display = publicShooterName(shooter).replace(/^@+/, '').trim();
  if (!display) {
    return shooter.username.slice(0, 2).toUpperCase();
  }
  const parts = display.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }
  return display.slice(0, 2).toUpperCase();
}
