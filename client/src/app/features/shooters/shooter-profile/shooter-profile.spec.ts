import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Club } from '../../../models/club';
import { Gathering } from '../../../models/gathering';
import { Score } from '../../../models/score';
import { UserPublicProfile } from '../../../models/user';
import { Video } from '../../../models/video';
import { ClubService } from '../../clubs/club.service';
import { GatheringService } from '../../gatherings/gathering.service';
import { VideoService } from '../../profile/video.service';
import { ScoreService } from '../../scores/score.service';
import { ShooterService } from '../shooter.service';
import { ShooterProfile } from './shooter-profile';

const PROFILE: UserPublicProfile = {
  id: 'u-1',
  firstName: 'Alex',
  lastName: 'Miller',
  username: 'alex_miller',
  titles: 'USPSA A-Class',
  guns: 'Walther Q5 Match SF',
  optics: 'Trijicon SRO',
  ammo: '124gr 9mm',
  instagramHandle: 'alexmiller_co',
  bio: 'Carry Optics competitor.',
  classifications: [
    {
      matchType: 'USPSA',
      division: 'Carry Optics',
      classification: 'A',
      memberNumber: 'A128490',
      powerFactor: 'MINOR',
    },
  ],
  homeClub: '/club/club-1',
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
];

const GATHERINGS: Gathering[] = [
  {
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
    club: '/club/club-1',
  },
];

const SCORES: Score[] = [
  {
    id: 's-1',
    alpha: 80,
    charlie: 16,
    delta: 4,
    mike: 0,
    noShoot: 0,
    user: '/user/u-1',
    gathering: '/club/club-1/gathering/g-1',
  },
];

const VIDEOS: Video[] = [
  {
    id: 'v-1',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    description: 'Stage 3 Field Course Run',
  },
];

describe('ShooterProfile', () => {
  let profileData: UserPublicProfile;

  beforeEach(async () => {
    profileData = PROFILE;
    await TestBed.configureTestingModule({
      imports: [ShooterProfile],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'u-1' }) } },
        },
        {
          provide: AuthService,
          useValue: { isAuthenticated: signal(true).asReadonly() },
        },
        { provide: ShooterService, useValue: { get: () => of(profileData) } },
        { provide: ClubService, useValue: { list: () => of(CLUBS) } },
        { provide: GatheringService, useValue: { list: () => of(GATHERINGS) } },
        { provide: ScoreService, useValue: { listForUserAtGathering: () => of(SCORES) } },
        { provide: VideoService, useValue: { list: () => of(VIDEOS) } },
      ],
    }).compileComponents();
  });

  it('displays resolved home club, match history with Alpha %, and embedded match videos', () => {
    const fixture = TestBed.createComponent(ShooterProfile);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Austin Practical Shooters');
    expect(el.textContent).toContain('Classification Card');
    expect(el.textContent).toContain('Carry Optics');
    expect(el.textContent).toContain('#A128490');
    expect(el.textContent).toContain('November USPSA Club Match');
    expect(el.textContent).toContain('80.0% Alpha');
    expect(el.textContent).toContain('Stage 3 Field Course Run');

    const thumbBtn = el.querySelector('.shooter-profile__thumb') as HTMLButtonElement;
    expect(thumbBtn).toBeTruthy();
    thumbBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('iframe')).toBeTruthy();
  });

  it('respects public alias and hides gear/bio when hideGearPublicly is true', () => {
    profileData = {
      ...PROFILE,
      displayAlias: 'Alex M.',
      useAliasPublicly: true,
      hideGearPublicly: true,
    };

    const fixture = TestBed.createComponent(ShooterProfile);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Alex M.');
    expect(el.textContent).not.toContain('Walther Q5 Match SF');
    expect(el.textContent).not.toContain('Carry Optics competitor.');
    expect(el.textContent).toContain('This shooter keeps gear and bio details private.');
  });
});
