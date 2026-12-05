import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Club } from '../../../models/club';
import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { Score } from '../../../models/score';
import { UserPublicProfile } from '../../../models/user';
import { GatheringService } from '../../gatherings/gathering.service';
import { RegistrationService } from '../../registrations/registration.service';
import { ScoreService } from '../../scores/score.service';
import { ShooterService } from '../../shooters/shooter.service';
import { ClubService } from '../club.service';
import { ClubDetail } from './club-detail';

const CLUB: Club = {
  id: 'club-1',
  name: 'Austin Practical Shooters',
  email: 'info@austin.example.com',
  address: '4800 Range Rd, Austin, TX 78745',
  socials: '@austinpractical',
  website: 'https://austin.example.com',
  latitude: 30.2145,
  longitude: -97.7681,
  contactName: 'Jordan Hayes — Match Director',
  phone: '(512) 555-0148',
  directions: 'Turn left at the red barn; main gate opens at 7:30 AM.',
  rangeRules: 'Cold range at all times.\nEye and ear protection required.',
};

const GATHERINGS: Gathering[] = [
  {
    id: 'g-future',
    address: '4800 Range Rd',
    city: 'Austin',
    state: 'TX',
    country: 'US',
    description: 'Future USPSA Match',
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
    id: 'g-past',
    address: '4800 Range Rd',
    city: 'Austin',
    state: 'TX',
    country: 'US',
    description: 'Completed USPSA Match',
    openDate: '2020-01-01T00:00:00Z',
    closeDate: '2020-01-10T00:00:00Z',
    startDate: '2020-01-15T00:00:00Z',
    endDate: '2020-01-15T00:00:00Z',
    price: 25,
    waiver: '',
    eventType: 'match',
    matchType: 'USPSA',
    club: '/club/club-1',
  },
];

const SHOOTERS: UserPublicProfile[] = [
  {
    id: 'u-1',
    firstName: 'Alex',
    lastName: 'Miller',
    username: 'alex_miller',
    titles: '',
    guns: '',
    optics: '',
    ammo: '',
    instagramHandle: '',
    bio: '',
    homeClub: null,
  },
];

const PAST_REG: Registration = {
  id: 'r-1',
  division: 'Carry Optics',
  classification: 'A',
  powerFactor: 'MINOR',
  memberNumber: 'A128490',
  category: 0,
  user: '/user/u-1',
  gathering: '/club/club-1/gathering/g-past',
};

const PAST_SCORE: Score = {
  id: 's-1',
  alpha: 90,
  charlie: 10,
  delta: 0,
  mike: 0,
  noShoot: 0,
  user: '/user/u-1',
  gathering: '/club/club-1/gathering/g-past',
};

describe('ClubDetail', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClubDetail],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'club-1' }) } },
        },
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: signal(false).asReadonly(),
            followsClub: () => false,
            managesClub: () => false,
          },
        },
        {
          provide: ClubService,
          useValue: { get: () => of(CLUB) },
        },
        {
          provide: GatheringService,
          useValue: { list: () => of(GATHERINGS), clubIdOf: () => 'club-1' },
        },
        {
          provide: ScoreService,
          useValue: {
            listForGathering: (id: string) => of(id === 'g-past' ? [PAST_SCORE] : []),
          },
        },
        {
          provide: RegistrationService,
          useValue: {
            listForGathering: (id: string) => of(id === 'g-past' ? [PAST_REG] : []),
          },
        },
        {
          provide: ShooterService,
          useValue: { list: () => of(SHOOTERS) },
        },
      ],
    }).compileComponents();
  });

  it('renders contact details, directions link, range rules, season standings, and matches', () => {
    const fixture = TestBed.createComponent(ClubDetail);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Jordan Hayes — Match Director');
    expect(el.textContent).toContain('(512) 555-0148');
    expect(el.textContent).toContain('Turn left at the red barn');
    expect(el.textContent).toContain('Cold range at all times.');
    expect(el.textContent).toContain('Future USPSA Match');
    expect(el.textContent).toContain('Completed USPSA Match');
    expect(el.textContent).toContain('Season Standings');
    expect(el.textContent).toContain('Alex Miller');

    const directionsLink = Array.from(el.querySelectorAll('a')).find((a) =>
      a.textContent?.includes('Get directions'),
    );
    expect(directionsLink?.getAttribute('href')).toContain('destination=30.2145,-97.7681');
  });
});
