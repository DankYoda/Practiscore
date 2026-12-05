import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Gathering } from '../../../models/gathering';
import { MatchType } from '../../../models/match-reference';
import { User } from '../../../models/user';
import { GatheringService } from '../../gatherings/gathering.service';
import { MatchReferenceService } from '../../gatherings/match-reference.service';
import { RegistrationService } from '../registration.service';
import { RegistrationForm } from './registration-form';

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
    {
      matchType: 'USPSA',
      division: 'Limited',
      classification: 'B',
      memberNumber: 'A128490',
      powerFactor: 'MAJOR',
    },
  ],
  roles: ['ROLE_USER'],
};

const GATHERING: Gathering = {
  id: 'g-1',
  address: '4800 Range Rd',
  city: 'Austin',
  state: 'TX',
  country: 'US',
  description: 'December USPSA Match',
  openDate: '2026-12-01T00:00:00Z',
  closeDate: '2026-12-18T00:00:00Z',
  startDate: '2026-12-19T00:00:00Z',
  endDate: '2026-12-19T00:00:00Z',
  price: 25,
  waiver: '',
  eventType: 'match',
  matchType: 'USPSA',
  club: '/club/c-1',
};

const MATCH_TYPES: MatchType[] = [
  {
    name: 'USPSA',
    category: 0,
    divisions: [
      { name: 'Carry Optics', matchType: '/match_type/USPSA' },
      { name: 'Limited', matchType: '/match_type/USPSA' },
    ],
    classifications: [
      { name: 'A', ordinal: 3, matchType: '/match_type/USPSA' },
      { name: 'B', ordinal: 4, matchType: '/match_type/USPSA' },
    ],
  },
];

describe('RegistrationForm', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistrationForm],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'g-1' }) } },
        },
        {
          provide: AuthService,
          useValue: { currentUser: signal(USER).asReadonly() },
        },
        { provide: GatheringService, useValue: { getById: () => of(GATHERING) } },
        { provide: MatchReferenceService, useValue: { listMatchTypes: () => of(MATCH_TYPES) } },
        {
          provide: RegistrationService,
          useValue: { listForGathering: () => of([]), create: () => of({}) },
        },
      ],
    }).compileComponents();
  });

  it('auto-fills from the shooter Classification Card and switches divisions on quick-pick', () => {
    const fixture = TestBed.createComponent(RegistrationForm);
    fixture.detectChanges();

    const comp = fixture.componentInstance as unknown as {
      form: { getRawValue(): Record<string, unknown> };
    };
    expect(comp.form.getRawValue()).toMatchObject({
      division: 'Carry Optics',
      classification: 'A',
      powerFactor: 'MINOR',
      memberNumber: 'A128490',
    });

    const el = fixture.nativeElement as HTMLElement;
    const limitedBtn = Array.from(el.querySelectorAll('.registration-form__card-pick')).find((b) =>
      b.textContent?.includes('Limited'),
    ) as HTMLButtonElement;
    limitedBtn.click();
    fixture.detectChanges();

    expect(comp.form.getRawValue()).toMatchObject({
      division: 'Limited',
      classification: 'B',
      powerFactor: 'MAJOR',
      memberNumber: 'A128490',
    });
  });
});
