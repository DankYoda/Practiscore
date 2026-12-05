import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { Club } from '../../models/club';
import { Gathering } from '../../models/gathering';
import { Registration } from '../../models/registration';
import { User } from '../../models/user';
import { ClubService } from '../clubs/club.service';
import { GatheringService } from '../gatherings/gathering.service';
import { RegistrationService } from '../registrations/registration.service';
import { Dashboard } from './dashboard';

const TEST_USER: User = {
  id: 'u-1',
  firstName: 'Alex',
  lastName: 'Miller',
  username: 'alex_miller',
  email: 'alex.miller@example.com',
  emailVerified: false,
  titles: '',
  guns: '',
  optics: '',
  ammo: '',
  instagramHandle: '',
  bio: '',
  homeClub: '/club/club-1',
  managedClub: null,
  roles: ['ROLE_USER'],
};

const TEST_CLUBS: Club[] = [
  {
    id: 'club-1',
    name: 'Austin Practical Shooters',
    email: 'info@austin.example.com',
    address: '4800 Range Rd, Austin, TX',
    socials: '',
    website: '',
  },
];

const TEST_GATHERINGS: Gathering[] = [
  {
    id: 'g-1',
    address: '4800 Range Rd',
    city: 'Austin',
    state: 'TX',
    country: 'US',
    description: 'Upcoming USPSA Match',
    openDate: '2026-12-01T00:00:00Z',
    closeDate: '2099-12-31T00:00:00Z',
    startDate: '2099-05-10T00:00:00Z',
    endDate: '2099-05-10T00:00:00Z',
    price: 25,
    waiver: '',
    eventType: 'match',
    matchType: 'USPSA',
    club: '/club/club-1',
  },
  {
    id: 'g-2',
    address: '4800 Range Rd',
    city: 'Austin',
    state: 'TX',
    country: 'US',
    description: 'Open Safety Clinic',
    openDate: '2026-12-01T00:00:00Z',
    closeDate: '2099-12-31T00:00:00Z',
    startDate: '2099-06-01T00:00:00Z',
    endDate: '2099-06-01T00:00:00Z',
    price: 0,
    waiver: '',
    eventType: 'class',
    matchType: 'USPSA',
    club: '/club/club-1',
  },
];

const TEST_REGISTRATIONS: Registration[] = [
  {
    id: 'reg-1',
    division: 'Carry Optics',
    classification: 'A',
    powerFactor: 'MINOR',
    memberNumber: 'A128451',
    category: 0,
    user: '/user/u-1',
    gathering: '/club/club-1/gathering/g-1',
  },
];

describe('Dashboard', () => {
  const resendVerificationEmail = vi.fn(() => of(void 0));
  const cancelRegistration = vi.fn(() => of(void 0));

  beforeEach(async () => {
    resendVerificationEmail.mockClear();
    cancelRegistration.mockClear();

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: AuthService,
          useValue: {
            currentUser: signal(TEST_USER).asReadonly(),
            managedClubId: signal(null).asReadonly(),
            followedClubIds: signal(new Set(['club-1'])).asReadonly(),
            resendVerificationEmail,
          },
        },
        {
          provide: GatheringService,
          useValue: { list: () => of(TEST_GATHERINGS) },
        },
        {
          provide: RegistrationService,
          useValue: {
            listForUser: () => of(TEST_REGISTRATIONS),
            cancel: cancelRegistration,
          },
        },
        {
          provide: ClubService,
          useValue: { list: () => of(TEST_CLUBS) },
        },
      ],
    }).compileComponents();
  });

  it('renders greeting, email verification banner, upcoming registration, and open events', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Welcome back, Alex');
    expect(el.textContent).toContain('Verify your email address');
    expect(el.textContent).toContain('Austin Practical Shooters');
    expect(el.textContent).toContain('Upcoming USPSA Match');
    expect(el.textContent).toContain('Open Safety Clinic');
  });

  it('resends verification email when banner button is clicked', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const resendBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Resend email'),
    ) as HTMLButtonElement;
    resendBtn.click();
    fixture.detectChanges();

    expect(resendVerificationEmail).toHaveBeenCalledWith('u-1');
    expect(el.textContent).toContain('Verification email sent');
  });

  it('requires confirmation before withdrawing a registration', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const withdrawBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.trim() === 'Withdraw',
    ) as HTMLButtonElement;
    withdrawBtn.click();
    fixture.detectChanges();

    expect(cancelRegistration).not.toHaveBeenCalled();

    const confirmBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Confirm withdraw'),
    ) as HTMLButtonElement;
    confirmBtn.click();
    fixture.detectChanges();

    expect(cancelRegistration).toHaveBeenCalledWith('u-1', 'reg-1');
    expect(el.textContent).toContain('No upcoming registrations');
  });
});
