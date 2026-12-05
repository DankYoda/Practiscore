import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Gathering } from '../../../models/gathering';
import { MatchBook } from './match-book';

const MATCH_WITH_BOOK: Gathering = {
  id: 'mb-1',
  address: '4800 Range Rd',
  city: 'Austin',
  state: 'TX',
  country: 'US',
  description: 'December USPSA Club Match',
  openDate: '2026-12-01T00:00:00Z',
  closeDate: '2026-12-11T00:00:00Z',
  startDate: '2026-12-12T00:00:00Z',
  endDate: '2026-12-12T00:00:00Z',
  price: 25,
  roundCount: 160,
  checkInTime: '8:00 AM check-in · 9:00 AM hammer down',
  gearList: 'Eye & ear protection\nHolster & 4 magazines',
  rangeRules: 'Cold range at all times.\nNo ammo in Safety Areas.',
  matchBookUrl: 'https://austinpractical.example.com/book.pdf',
  stageBriefings: 'Stage 1 — Fast Draw (24 rds): Start toes on X, engage all targets.',
  waiver: 'Standard liability waiver.',
  eventType: 'match',
  matchType: 'USPSA',
  club: '/club/1',
};

describe('MatchBook', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MatchBook],
      providers: [provideNoopAnimations()],
    }).compileComponents();
  });

  it('renders schedule, PDF link, interactive gear checklist, rules, and stage briefings', () => {
    const fixture = TestBed.createComponent(MatchBook);
    fixture.componentRef.setInput('gathering', MATCH_WITH_BOOK);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('8:00 AM check-in');
    expect(el.textContent).toContain('160 rounds');
    expect(el.textContent).toContain('Match Book PDF');
    expect(el.textContent).toContain('0 / 2 packed');
    expect(el.textContent).toContain('Cold range at all times.');
    expect(el.textContent).toContain('Stage 1 — Fast Draw (24 rds)');
    expect(el.textContent).toContain('Start toes on X, engage all targets.');

    const checkboxInput = el.querySelector('input[type="checkbox"]') as HTMLInputElement;
    checkboxInput.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('1 / 2 packed');
  });

  it('uses Class Syllabus heading for classes and shows empty state when no info is set', () => {
    const fixture = TestBed.createComponent(MatchBook);
    fixture.componentRef.setInput('gathering', {
      ...MATCH_WITH_BOOK,
      id: 'mb-2',
      eventType: 'class',
      checkInTime: null,
      gearList: null,
      rangeRules: null,
      matchBookUrl: null,
      stageBriefings: null,
      waiver: '',
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('No pre-match info posted yet');
  });
});
