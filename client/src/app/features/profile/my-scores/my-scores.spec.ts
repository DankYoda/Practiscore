import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Gathering } from '../../../models/gathering';
import { Registration } from '../../../models/registration';
import { Score } from '../../../models/score';
import { User } from '../../../models/user';
import { GatheringService } from '../../gatherings/gathering.service';
import { RegistrationService } from '../../registrations/registration.service';
import { ScoreService } from '../../scores/score.service';
import { MyScores } from './my-scores';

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
  description: 'November USPSA Club Match',
  openDate: '2026-11-01T00:00:00Z',
  closeDate: '2026-11-13T00:00:00Z',
  startDate: '2026-11-14T00:00:00Z',
  endDate: '2026-11-14T00:00:00Z',
  price: 25,
  waiver: '',
  eventType: 'match',
  matchType: 'USPSA',
  club: '/club/c-1',
};

const REG: Registration = {
  id: 'r-1',
  division: 'Carry Optics',
  classification: 'A',
  powerFactor: 'MINOR',
  memberNumber: 'A128490',
  category: 0,
  user: '/user/u-1',
  gathering: '/club/c-1/gathering/g-1',
};

const SCORE: Score = {
  id: 's-1',
  alpha: 80,
  charlie: 20,
  delta: 0,
  mike: 0,
  noShoot: 0,
  user: '/user/u-1',
  gathering: '/club/c-1/gathering/g-1',
};

describe('MyScores', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyScores],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        { provide: AuthService, useValue: { currentUser: signal(USER).asReadonly() } },
        { provide: GatheringService, useValue: { list: () => of([GATHERING]) } },
        {
          provide: RegistrationService,
          useValue: { listForUser: () => of([REG]), listForGathering: () => of([REG]) },
        },
        { provide: ScoreService, useValue: { listForGathering: () => of([SCORE]) } },
      ],
    }).compileComponents();
  });

  it('displays personal stats, resolved match name, and opens the shareable result card', () => {
    const fixture = TestBed.createComponent(MyScores);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Overall Alpha %');
    expect(el.textContent).toContain('80.0%');
    expect(el.textContent).toContain('November USPSA Club Match');
    expect(el.textContent).toContain('#1 / 1');

    const shareBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Share card'),
    ) as HTMLButtonElement;
    shareBtn.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Copy summary');
    expect(el.textContent).toContain('Download PNG');
  });
});
