import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { MatchType } from '../../../models/match-reference';
import { User } from '../../../models/user';
import { MatchReferenceService } from '../../gatherings/match-reference.service';
import { UserProfileService } from '../user-profile.service';
import { MyClassifications } from './my-classifications';

const USER: User = {
  id: 'u-1',
  firstName: 'Alex',
  lastName: 'Miller',
  username: 'alex_miller',
  email: 'alex@example.com',
  emailVerified: true,
  titles: '',
  guns: '',
  optics: '',
  ammo: '',
  instagramHandle: '',
  bio: '',
  homeClub: null,
  managedClub: null,
  classifications: [
    {
      matchType: 'USPSA',
      division: 'Carry Optics',
      classification: 'A',
      memberNumber: 'A128490',
      powerFactor: 'MINOR',
    },
  ],
  roles: ['ROLE_USER'],
};

const MATCH_TYPES: MatchType[] = [
  {
    name: 'USPSA',
    category: 0,
    divisions: [
      { name: 'Carry Optics', matchType: '/match_type/USPSA' },
      { name: 'Production', matchType: '/match_type/USPSA' },
    ],
    classifications: [
      { name: 'GM', ordinal: 1, matchType: '/match_type/USPSA' },
      { name: 'M', ordinal: 2, matchType: '/match_type/USPSA' },
      { name: 'A', ordinal: 3, matchType: '/match_type/USPSA' },
      { name: 'B', ordinal: 4, matchType: '/match_type/USPSA' },
    ],
  },
];

describe('MyClassifications', () => {
  const patch = vi.fn(() => of(USER));
  const refreshSession = vi.fn(() => of(USER));

  beforeEach(async () => {
    patch.mockClear();
    refreshSession.mockClear();

    await TestBed.configureTestingModule({
      imports: [MyClassifications],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: AuthService,
          useValue: {
            currentUser: signal(USER).asReadonly(),
            refreshSession,
          },
        },
        {
          provide: UserProfileService,
          useValue: { patch },
        },
        {
          provide: MatchReferenceService,
          useValue: { listMatchTypes: () => of(MATCH_TYPES) },
        },
      ],
    }).compileComponents();
  });

  it('renders existing classifications and saves a newly added division', () => {
    const fixture = TestBed.createComponent(MyClassifications);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Carry Optics');
    expect(el.textContent).toContain('#A128490');

    const comp = fixture.componentInstance as unknown as {
      form: { patchValue(v: object): void };
      saveEntry(): void;
    };
    comp.form.patchValue({
      matchType: 'USPSA',
      division: 'Production',
      classification: 'B',
      powerFactor: 'MINOR',
      memberNumber: 'A128490',
    });
    comp.saveEntry();

    expect(patch).toHaveBeenCalledWith('u-1', {
      classifications: [
        USER.classifications![0],
        {
          matchType: 'USPSA',
          division: 'Production',
          classification: 'B',
          memberNumber: 'A128490',
          powerFactor: 'MINOR',
        },
      ],
    });
  });

  it('removes a division from the classification card', () => {
    const fixture = TestBed.createComponent(MyClassifications);
    fixture.detectChanges();

    const removeBtn = (fixture.nativeElement as HTMLElement).querySelector(
      'button[aria-label="Remove USPSA Carry Optics"]',
    ) as HTMLButtonElement;
    removeBtn.click();

    expect(patch).toHaveBeenCalledWith('u-1', { classifications: [] });
  });
});
