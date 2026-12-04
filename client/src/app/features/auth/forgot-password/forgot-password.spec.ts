import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../environments/environment';
import { ForgotPassword } from './forgot-password';

describe('ForgotPassword', () => {
  let http: HttpTestingController;

  function render() {
    const fixture = TestBed.createComponent(ForgotPassword);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  function submit(fixture: ReturnType<typeof render>['fixture'], email: string) {
    const input = fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement;
    input.value = email;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit'),
    );
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForgotPassword],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests a reset link and confirms without revealing whether the account exists', () => {
    const { fixture, el } = render();
    submit(fixture, ' carol+test@example.com ');

    const req = http.expectOne(
      `${environment.apiUrl}/user/carol%2Btest%40example.com/password/reset/send`,
    );
    expect(req.request.method).toBe('POST');
    req.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(el.querySelector('h1')?.textContent).toContain('Check your email');
    expect(el.textContent).toContain('If an account uses carol+test@example.com');
  });

  it('explains rate limiting', () => {
    const { fixture, el } = render();
    submit(fixture, 'carol@example.com');

    http
      .expectOne(`${environment.apiUrl}/user/carol%40example.com/password/reset/send`)
      .flush({ title: 'An error occurred' }, { status: 429, statusText: 'Too Many Requests' });
    fixture.detectChanges();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Too many requests');
    expect(el.querySelector('form')).not.toBeNull();
  });

  it('does not submit an invalid address', () => {
    const { fixture } = render();
    submit(fixture, 'not-an-email');
    http.expectNone(() => true);
  });

  it('lets the user go back and try another address', () => {
    const { fixture, el } = render();
    submit(fixture, 'carol@example.com');
    http.expectOne(() => true).flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    (el.querySelector('.auth-card__link-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('form')).not.toBeNull();
  });
});
