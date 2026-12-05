import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { MatchType } from '../../models/match-reference';
import { MatchReferenceService } from '../gatherings/match-reference.service';
import { ReferenceGuide } from './reference-guide';

const MATCH_TYPES: MatchType[] = [
  {
    name: 'USPSA',
    category: (1 << 0) | (1 << 3), // Junior + Lady
    divisions: [
      { name: 'Production', matchType: '/match_type/USPSA' },
      { name: 'Carry Optics', matchType: '/match_type/USPSA' },
    ],
    classifications: [
      { name: 'U', ordinal: 7, matchType: '/match_type/USPSA' },
      { name: 'GM', ordinal: 1, matchType: '/match_type/USPSA' },
    ],
  },
  {
    name: 'IDPA',
    category: 1 << 5, // Military
    divisions: [{ name: 'SSP', matchType: '/match_type/IDPA' }],
    classifications: [{ name: 'UN', ordinal: 7, matchType: '/match_type/IDPA' }],
  },
];

describe('ReferenceGuide', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReferenceGuide],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: MatchReferenceService,
          useValue: { listMatchTypes: () => of(MATCH_TYPES) },
        },
      ],
    }).compileComponents();
  });

  it('displays divisions, sorted classifications, and categories, and switches disciplines', () => {
    const fixture = TestBed.createComponent(ReferenceGuide);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Carry Optics');
    expect(el.textContent).toContain('Production');
    expect(el.textContent).toContain('Grand Master');
    expect(el.textContent).toContain('Junior');
    expect(el.textContent).toContain('Lady');

    const codes = Array.from(el.querySelectorAll('.guide__class-code')).map((n) =>
      n.textContent?.trim(),
    );
    expect(codes).toEqual(['GM', 'U']);

    const idpaBtn = Array.from(el.querySelectorAll('.mac-segmented__btn')).find((b) =>
      b.textContent?.includes('IDPA'),
    ) as HTMLButtonElement;
    idpaBtn.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('SSP');
    expect(el.textContent).toContain('Military');
  });
});
