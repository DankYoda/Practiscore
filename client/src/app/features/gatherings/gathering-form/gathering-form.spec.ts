import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Gathering } from '../../../models/gathering';
import { GatheringService } from '../gathering.service';
import { MatchReferenceService } from '../match-reference.service';
import { GatheringForm } from './gathering-form';

@Component({ template: '' })
class Blank {}

describe('GatheringForm dates', () => {
  const saved = { id: 'g-1' } as Gathering;
  const gatherings = {
    getById: vi.fn(),
    create: vi.fn(() => of(saved)),
    patch: vi.fn(() => of(saved)),
  };

  async function render(id: string | null) {
    await TestBed.configureTestingModule({
      imports: [GatheringForm],
      providers: [
        provideRouter([{ path: 'matches/:id', component: Blank }]),
        provideNoopAnimations(),
        { provide: GatheringService, useValue: gatherings },
        { provide: MatchReferenceService, useValue: { listMatchTypes: () => of([]) } },
        { provide: AuthService, useValue: { managedClubId: signal('club-1') } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(GatheringForm);
    fixture.detectChanges();
    return fixture;
  }

  function setInput(el: HTMLElement, name: string, value: string) {
    const input = el.querySelector(`[formControlName="${name}"]`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  afterEach(() => vi.clearAllMocks());

  it('sends the calendar days as ISO-8601 timestamps at midnight UTC', async () => {
    const fixture = await render(null);
    const el = fixture.nativeElement as HTMLElement;
    for (const name of ['description', 'address', 'city', 'state', 'country', 'eventType']) {
      setInput(el, name, 'x');
    }
    setInput(el, 'openDate', '2027-01-01');
    setInput(el, 'closeDate', '2027-02-01');
    setInput(el, 'startDate', '2027-02-13');
    setInput(el, 'endDate', '2027-02-14');
    // matchType is a mat-select; set it directly.
    (
      fixture.componentInstance as unknown as { form: { patchValue(v: object): void } }
    ).form.patchValue({
      matchType: 'USPSA',
    });
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));

    expect(gatherings.create).toHaveBeenCalledWith(
      'club-1',
      expect.objectContaining({
        openDate: '2027-01-01T00:00:00Z',
        closeDate: '2027-02-01T00:00:00Z',
        startDate: '2027-02-13T00:00:00Z',
        endDate: '2027-02-14T00:00:00Z',
      }),
    );
  });

  it('fills the date inputs with the UTC calendar day when editing', async () => {
    gatherings.getById.mockReturnValue(
      of({
        id: 'g-1',
        description: 'd',
        address: 'a',
        city: 'c',
        state: 's',
        country: 'US',
        openDate: '2027-01-01T00:00:00+00:00',
        closeDate: '2027-02-01T00:00:00+00:00',
        startDate: '2027-02-13T00:00:00+00:00',
        endDate: '2027-02-14T00:00:00+00:00',
        waiver: '',
        eventType: 'match',
        matchType: 'USPSA',
      } as Gathering),
    );
    const fixture = await render('g-1');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const value = (name: string) =>
      (el.querySelector(`[formControlName="${name}"]`) as HTMLInputElement).value;

    expect(value('openDate')).toBe('2027-01-01');
    expect(value('startDate')).toBe('2027-02-13');
    expect(value('endDate')).toBe('2027-02-14');
  });
});
