import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ShooterTools } from './shooter-tools';

describe('ShooterTools', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShooterTools],
      providers: [provideRouter([]), provideNoopAnimations()],
    }).compileComponents();
  });

  it('renders Power Factor calculator and updates when a bullet preset is clicked', () => {
    const fixture = TestBed.createComponent(ShooterTools);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Shooter Tools');
    expect(el.textContent).toContain('132.1'); // 124 * 1065 / 1000

    const preset180 = Array.from(el.querySelectorAll('.tools__chip')).find((b) =>
      b.textContent?.includes('180 gr'),
    ) as HTMLButtonElement;
    preset180.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('191.7'); // 180 * 1065 / 1000
    expect(el.textContent).toContain('Major');
  });
});
