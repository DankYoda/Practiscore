import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { Club } from '../../../models/club';
import { User } from '../../../models/user';
import { ClubService } from '../../clubs/club.service';
import { UserProfileService } from '../user-profile.service';
import { ProfileDetails } from './profile-details';

const USER: User = {
  id: 'u-1',
  firstName: 'Alex',
  lastName: 'Miller',
  username: 'alex_miller',
  email: 'alex@example.com',
  emailVerified: false,
  titles: 'A-Class',
  guns: 'Walther Q5',
  optics: 'SRO',
  ammo: '124gr',
  instagramHandle: 'alex',
  bio: 'Shooter',
  homeClub: '/club/club-1',
  managedClub: null,
  roles: ['ROLE_USER'],
};

const CLUBS: Club[] = [
  {
    id: 'club-1',
    name: 'Austin Practical Shooters',
    email: 'info@austin.example.com',
    address: '4800 Range Rd',
    socials: '',
    website: '',
  },
  {
    id: 'club-2',
    name: 'Front Range Action Pistol',
    email: 'info@denver.example.com',
    address: '12900 E 104th Ave',
    socials: '',
    website: '',
  },
];

describe('ProfileDetails', () => {
  const patch = vi.fn(() => of(USER));
  const refreshSession = vi.fn(() => of(USER));
  const resendVerificationEmail = vi.fn(() => of(void 0));

  beforeEach(async () => {
    patch.mockClear();
    refreshSession.mockClear();
    resendVerificationEmail.mockClear();

    await TestBed.configureTestingModule({
      imports: [ProfileDetails],
      providers: [
        provideNoopAnimations(),
        {
          provide: AuthService,
          useValue: {
            currentUser: signal(USER).asReadonly(),
            refreshSession,
            resendVerificationEmail,
          },
        },
        {
          provide: UserProfileService,
          useValue: { patch, changeEmail: vi.fn(), changePassword: vi.fn() },
        },
        {
          provide: ClubService,
          useValue: { list: () => of(CLUBS) },
        },
      ],
    }).compileComponents();
  });

  it('sends selected homeClub IRI when saving details', () => {
    const fixture = TestBed.createComponent(ProfileDetails);
    fixture.detectChanges();

    (
      fixture.componentInstance as unknown as { detailsForm: { patchValue(v: object): void } }
    ).detailsForm.patchValue({ homeClubId: 'club-2' });

    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));

    expect(patch).toHaveBeenCalledWith(
      'u-1',
      expect.objectContaining({
        firstName: 'Alex',
        lastName: 'Miller',
        homeClub: '/club/club-2',
      }),
    );
  });

  it('shows Unverified badge and resends verification email when clicked', () => {
    const fixture = TestBed.createComponent(ProfileDetails);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Unverified');

    const resendBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Resend verification email'),
    ) as HTMLButtonElement;
    resendBtn.click();
    fixture.detectChanges();

    expect(resendVerificationEmail).toHaveBeenCalledWith('u-1');
    expect(el.textContent).toContain('Verification email sent');
  });

  it('previews public alias and patches privacy settings on submit', () => {
    const fixture = TestBed.createComponent(ProfileDetails);
    fixture.detectChanges();

    (
      fixture.componentInstance as unknown as {
        privacyForm: { patchValue(v: object): void };
        savePrivacy(): void;
      }
    ).privacyForm.patchValue({
      displayAlias: 'Alex M.',
      useAliasPublicly: true,
      hideGearPublicly: true,
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Shown as Alex M.');

    (fixture.componentInstance as unknown as { savePrivacy(): void }).savePrivacy();

    expect(patch).toHaveBeenCalledWith('u-1', {
      displayAlias: 'Alex M.',
      useAliasPublicly: true,
      hideGearPublicly: true,
    });
  });
});
