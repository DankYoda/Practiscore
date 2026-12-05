import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { User, UserPublicProfile } from '../../../models/user';
import { RegistrationService } from '../../registrations/registration.service';
import { ScoreService } from '../../scores/score.service';
import { ShooterService } from '../../shooters/shooter.service';
import { GatheringService } from '../gathering.service';
import { MatchReferenceService } from '../match-reference.service';
import { GatheringDetail } from './gathering-detail';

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
  roles: ['ROLE_USER'],
};

const GATHERING: Gathering = {
  id: 'g-1',
  address: '4800 Range Rd',
  city: 'Austin',
  state: 'TX',
  country: 'US',
  description: 'December USPSA Club Match',
  openDate: '2026-12-01T00:00:00Z',
  closeDate: '2099-12-31T00:00:00Z',
  startDate: '2099-05-10T00:00:00Z',
  endDate: '2099-05-10T00:00:00Z',
  price: 25,
  capacity: 6,
  squadCount: 2,
  squadCapacity: 2,
  roundCount: 160,
  matchLevel: 'Level I',
  waiver: '',
  eventType: 'match',
  matchType: 'USPSA',
  club: '/club/c-1',
};

const REGISTRATIONS: Registration[] = [
  {
    id: 'r-1',
    division: 'Carry Optics',
    classification: 'A',
    powerFactor: 'MINOR',
    memberNumber: 'A128451',
    category: 0,
    squad: 1,
    user: '/user/u-1',
    gathering: '/club/c-1/gathering/g-1',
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

describe('GatheringDetail squadding and in-place registration', () => {
  const patch = vi.fn((_userId: string, _id: string, input: Partial<Registration>) =>
    of({ ...REGISTRATIONS[0], ...input }),
  );
  const cancel = vi.fn(() => of(void 0));

  beforeEach(async () => {
    patch.mockClear();
    cancel.mockClear();

    await TestBed.configureTestingModule({
      imports: [GatheringDetail],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'g-1' }) } },
        },
        {
          provide: AuthService,
          useValue: {
            currentUser: signal(USER).asReadonly(),
            isAuthenticated: signal(true).asReadonly(),
            managesClub: () => false,
          },
        },
        {
          provide: GatheringService,
          useValue: { getById: () => of(GATHERING), clubIdOf: () => 'c-1' },
        },
        {
          provide: RegistrationService,
          useValue: { listForGathering: () => of(REGISTRATIONS), patch, cancel },
        },
        {
          provide: ScoreService,
          useValue: { listForGathering: () => of([]) },
        },
        {
          provide: ShooterService,
          useValue: { list: () => of(SHOOTERS) },
        },
        {
          provide: MatchReferenceService,
          useValue: { listMatchTypes: () => of([]) },
        },
      ],
    }).compileComponents();
  });

  it('displays squad board with resolved shooter names and lets registered shooter switch squads', () => {
    const fixture = TestBed.createComponent(GatheringDetail);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const squadTab = Array.from(el.querySelectorAll('[role="tab"]')).find((t) =>
      t.textContent?.includes('Squadding & Roster'),
    ) as HTMLElement;
    squadTab.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Alex Miller');
    expect(el.textContent).toContain('Squad 1');
    expect(el.textContent).toContain('Squad 2');

    const joinSquad2 = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Join Squad 2'),
    ) as HTMLButtonElement;
    joinSquad2.click();
    fixture.detectChanges();

    expect(patch).toHaveBeenCalledWith('u-1', 'r-1', { squad: 2 });
    expect(el.textContent).toContain('Squad 2');
  });

  it('allows in-place registration withdrawal with confirmation', () => {
    const fixture = TestBed.createComponent(GatheringDetail);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const withdrawBtn = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Withdraw',
    ) as HTMLButtonElement;
    withdrawBtn.click();
    fixture.detectChanges();

    expect(cancel).not.toHaveBeenCalled();

    const confirmBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Confirm withdraw'),
    ) as HTMLButtonElement;
    confirmBtn.click();
    fixture.detectChanges();

    expect(cancel).toHaveBeenCalledWith('u-1', 'r-1');
  });
});
