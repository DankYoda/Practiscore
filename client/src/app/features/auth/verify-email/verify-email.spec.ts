import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../environments/environment';
import { VerifyEmail } from './verify-email';

describe('VerifyEmail', () => {
  let http: HttpTestingController;
  const verifyUrl = `${environment.apiUrl}/user/user-1/email/verify`;
  const resendUrl = `${environment.apiUrl}/user/user-1/email/verify/send`;

  async function render(query: Record<string, string>) {
    await TestBed.configureTestingModule({
      imports: [VerifyEmail],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
        },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(VerifyEmail);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  function click(el: HTMLElement, label: string) {
    const button = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes(label),
    );
    expect(button, `button "${label}"`).toBeDefined();
    button!.click();
  }

  afterEach(() => http.verify());

  it('verifies with the emailed token as soon as the page opens', async () => {
    const { fixture, el } = await render({ userId: 'user-1', token: 'v3.local.abc' });
    expect(el.querySelector('h1')?.textContent).toContain('Verifying');

    const req = http.expectOne(verifyUrl);
    expect(req.request.method).toBe('PUT');
    expect(req.request.headers.get('Authorization')).toBe('Bearer v3.local.abc');
    req.flush(null);
    fixture.detectChanges();

    expect(el.querySelector('h1')?.textContent).toContain('Email verified');
    expect(el.querySelector('a[href="/login"]')).not.toBeNull();
  });

  it('offers a new link when the token is rejected, and sends it', async () => {
    const { fixture, el } = await render({ userId: 'user-1', token: 'expired' });
    http
      .expectOne(verifyUrl)
      .flush({ title: 'An error occurred' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(el.querySelector('h1')?.textContent).toContain("This link can't be used");

    click(el, 'Send me a new link');
    const req = http.expectOne(resendUrl);
    expect(req.request.method).toBe('POST');
    req.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(el.querySelector('[role="status"]')?.textContent).toContain("We've sent a new link");
  });

  it('shows the rate-limit error and keeps the resend button', async () => {
    const { fixture, el } = await render({ userId: 'user-1', token: 'expired' });
    http
      .expectOne(verifyUrl)
      .flush({ title: 'An error occurred' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    click(el, 'Send me a new link');
    http
      .expectOne(resendUrl)
      .flush(
        { title: 'An error occurred', detail: 'Too many requests' },
        { status: 429, statusText: 'Too Many Requests' },
      );
    fixture.detectChanges();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Too many requests');
    expect(el.textContent).toContain('Send me a new link');
  });

  it('does not call the API when the link is incomplete', async () => {
    const { el } = await render({ userId: 'user-1' });
    http.expectNone(verifyUrl);
    expect(el.querySelector('h1')?.textContent).toContain("This link can't be used");
  });

  it('lets the user retry after a server error', async () => {
    const { fixture, el } = await render({ userId: 'user-1', token: 't' });
    http
      .expectOne(verifyUrl)
      .flush({ title: 'Server error' }, { status: 500, statusText: 'Internal Server Error' });
    fixture.detectChanges();
    expect(el.querySelector('h1')?.textContent).toContain("Couldn't verify");

    click(el, 'Try again');
    http.expectOne(verifyUrl).flush(null);
    fixture.detectChanges();
    expect(el.querySelector('h1')?.textContent).toContain('Email verified');
  });
});
