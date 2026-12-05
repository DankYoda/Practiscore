import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { filter, map, startWith } from 'rxjs';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../auth/auth.service';

interface NavLink {
  label: string;
  path: string;
  icon: string;
}

const THEME_STORAGE_KEY = 'practiscore-theme';

@Component({
  selector: 'app-shell',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatSidenavModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  protected readonly auth = inject(AuthService);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly router = inject(Router);

  protected readonly isHandset = toSignal(
    this.breakpointObserver.observe(Breakpoints.Handset).pipe(map((result) => result.matches)),
    { initialValue: false },
  );

  protected readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly sectionTitle = computed(() => {
    const url = this.currentUrl();
    if (url.startsWith('/home')) return 'Home';
    if (url.startsWith('/matches')) return 'Matches & Events';
    if (url.startsWith('/clubs')) return 'Clubs';
    if (url.startsWith('/shooters')) return 'Shooters';
    if (url.startsWith('/scores')) return 'Scores';
    if (url.startsWith('/guide')) return 'Divisions & Classes Guide';
    if (url.startsWith('/tools')) return 'Shooter Tools';
    if (url.startsWith('/profile')) return 'Profile';
    if (url.startsWith('/login')) return 'Log in';
    if (url.startsWith('/register')) return 'Create Account';
    return 'PractiScore';
  });

  protected readonly userInitials = computed(() => {
    const user = this.auth.currentUser();
    if (!user) return '';
    const first = user.firstName?.trim()?.[0] ?? '';
    const last = user.lastName?.trim()?.[0] ?? '';
    return (first + last || user.username.slice(0, 2)).toUpperCase();
  });

  protected readonly isDark = signal(false);

  protected readonly navLinks: NavLink[] = [
    { label: 'Matches', path: '/matches', icon: 'event' },
    { label: 'Clubs', path: '/clubs', icon: 'groups' },
    { label: 'Shooters', path: '/shooters', icon: 'person_search' },
    { label: 'Scores', path: '/scores', icon: 'leaderboard' },
    { label: 'Guide', path: '/guide', icon: 'menu_book' },
    { label: 'Tools', path: '/tools', icon: 'calculate' },
  ];

  constructor() {
    this.initTheme();
  }

  private initTheme(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    const stored = window.localStorage?.getItem(THEME_STORAGE_KEY);
    const dark = stored === 'dark';
    this.isDark.set(dark);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }

  toggleTheme(): void {
    const next = !this.isDark();
    this.isDark.set(next);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
    }
    if (typeof window !== 'undefined') {
      window.localStorage?.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
    }
  }

  logout(): void {
    this.auth.logout().subscribe(() => this.router.navigate(['/']));
  }
}
