import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Gathering } from '../../../models/gathering';
import { GatheringService } from '../gathering.service';
import { GatheringList } from './gathering-list';

const SAMPLE_GATHERINGS: Gathering[] = [
  {
    id: '1',
    address: '100 Range Rd',
    city: 'Austin',
    state: 'TX',
    country: 'US',
    latitude: 30.2145,
    longitude: -97.7681,
    description: 'Upcoming USPSA Match',
    openDate: '2026-12-01T00:00:00Z',
    closeDate: '2099-12-31T00:00:00Z',
    startDate: '2099-05-10T00:00:00Z',
    endDate: '2099-05-10T00:00:00Z',
    price: 25,
    capacity: 6,
    roundCount: 160,
    matchLevel: 'Level II',
    registrationCount: 4,
    waiver: '',
    eventType: 'match',
    matchType: 'USPSA',
    club: '/club/1',
  },
  {
    id: '2',
    address: '200 Pistol Ln',
    city: 'Denver',
    state: 'CO',
    country: 'US',
    description: 'Free Intro Class',
    openDate: '2026-12-01T00:00:00Z',
    closeDate: '2099-12-31T00:00:00Z',
    startDate: '2099-06-15T00:00:00Z',
    endDate: '2099-06-16T00:00:00Z',
    price: 0,
    waiver: '',
    eventType: 'class',
    matchType: 'Steel Challenge',
    club: '/club/2',
  },
  {
    id: '3',
    address: '300 Old Rd',
    city: 'Dallas',
    state: 'TX',
    country: 'US',
    description: 'Completed Match',
    openDate: '2020-01-01T00:00:00Z',
    closeDate: '2020-01-10T00:00:00Z',
    startDate: '2020-01-15T00:00:00Z',
    endDate: '2020-01-15T00:00:00Z',
    price: 20,
    waiver: '',
    eventType: 'match',
    matchType: 'USPSA',
    club: '/club/1',
  },
];

describe('GatheringList', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GatheringList],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: GatheringService,
          useValue: { list: () => of(SAMPLE_GATHERINGS) },
        },
        {
          provide: AuthService,
          useValue: { managedClubId: () => null },
        },
      ],
    }).compileComponents();
  });

  it('defaults to upcoming events and displays registration status badges', () => {
    const fixture = TestBed.createComponent(GatheringList);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const titles = Array.from(el.querySelectorAll('.gathering-card__title')).map((n) =>
      n.textContent?.trim(),
    );
    expect(titles).toEqual(['Upcoming USPSA Match', 'Free Intro Class']);
    expect(el.textContent).toContain('Reg. open');
    expect(el.textContent).toContain('Level II');
    expect(el.textContent).toContain('2 spots left');
    expect(el.textContent).toContain('~160 rds');
    expect(el.textContent).toContain('Free');
  });

  it('switches to Calendar view when Calendar toggle is clicked', () => {
    const fixture = TestBed.createComponent(GatheringList);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const calendarBtn = Array.from(el.querySelectorAll('.mac-segmented__btn')).find((b) =>
      b.textContent?.includes('Calendar'),
    ) as HTMLButtonElement;
    calendarBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('app-gathering-calendar')).toBeTruthy();
    expect(el.querySelector('.gathering-list__grid')).toBeFalsy();
  });

  it('switches to Map view and shows mapped events', () => {
    const fixture = TestBed.createComponent(GatheringList);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const mapBtn = Array.from(el.querySelectorAll('.mac-segmented__btn')).find((b) =>
      b.textContent?.includes('Map'),
    ) as HTMLButtonElement;
    mapBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('app-location-map')).toBeTruthy();
    expect(el.textContent).toContain('Upcoming USPSA Match');
  });

  it('switches to Past timeframe to show completed events', () => {
    const fixture = TestBed.createComponent(GatheringList);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const pastBtn = Array.from(el.querySelectorAll('.mac-segmented__btn')).find((b) =>
      b.textContent?.includes('Past'),
    ) as HTMLButtonElement;
    pastBtn.click();
    fixture.detectChanges();

    const titles = Array.from(el.querySelectorAll('.gathering-card__title')).map((n) =>
      n.textContent?.trim(),
    );
    expect(titles).toEqual(['Completed Match']);
    expect(el.textContent).toContain('Completed');
  });
});
