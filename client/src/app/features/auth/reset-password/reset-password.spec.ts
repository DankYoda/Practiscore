import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../environments/environment';
import { ResetPassword } from './reset-password';

describe('ResetPassword', () => {
  let http: HttpTestingController;
  const resetUrl = `${environment.apiUrl}/user/user-1/password/reset`;

  async function render(query: Record<string, string>) {
    await TestBed.configureTestingModule({
      imports: [ResetPassword],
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
    const fixture = TestBed.createComponent(ResetPassword);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  function fill(
    fixture: Awaited<ReturnType<typeof render>>['fixture'],
    password: string,
    confirm: string,
  ) {
    const [first, second] = Array.from(
      fixture.nativeElement.querySelectorAll('input[type="password"]'),
    ) as HTMLInputElement[];
    first.value = password;
    first.dispatchEvent(new Event('input'));
    second.value = confirm;
    second.dispatchEvent(new Event('input'));
    second.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  }

  function submit(fixture: Awaited<ReturnType<typeof render>>['fixture']) {
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit'),
    );
    fixture.detectChanges();
  }

  afterEach(() => http.verify());

  it('sends the new password with the emailed token and confirms', async () => {
    const { fixture, el } = await render({ userId: 'user-1', token: 'v3.local.abc' });
    fill(fixture, 'a brand new password', 'a brand new password');
    submit(fixture);

    const req = http.expectOne(resetUrl);
    expect(req.request.method).toBe('PUT');
    expect(req.request.headers.get('Authorization')).toBe('Bearer v3.local.abc');
    expect(req.request.body).toEqual({ newPassword: 'a brand new password' });
    req.flush(null);

    // The reset signs out existing sessions, so the app re-checks who is signed in.
    http
      .expectOne(`${environment.apiUrl}/user/me`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    expect(el.querySelector('h1')?.textContent).toContain('Password updated');
  });

  it('shows the expired-link state when the API rejects the token', async () => {
    const { fixture, el } = await render({ userId: 'user-1', token: 'used-token' });
    fill(fixture, 'a brand new password', 'a brand new password');
    submit(fixture);

    http
      .expectOne(resetUrl)
      .flush({ title: 'An error occurred' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(el.querySelector('h1')?.textContent).toContain("This link can't be used");
    expect(el.querySelector('a[href="/forgot-password"]')).not.toBeNull();
  });

  it('shows the expired-link state straight away when the link is incomplete', async () => {
    const { el } = await render({ userId: 'user-1' });
    expect(el.querySelector('h1')?.textContent).toContain("This link can't be used");
    expect(el.querySelector('form')).toBeNull();
  });

  it('requires matching passwords of at least 14 characters', async () => {
    const { fixture, el } = await render({ userId: 'user-1', token: 't' });

    fill(fixture, 'short', 'short');
    submit(fixture);
    fill(fixture, 'a brand new password', 'a different password');
    submit(fixture);

    http.expectNone(resetUrl);
    expect(el.textContent).toContain("The passwords don't match.");
  });

  it('keeps the form open for other errors, such as a rejected password', async () => {
    const { fixture, el } = await render({ userId: 'user-1', token: 't' });
    fill(fixture, 'a brand new password', 'a brand new password');
    submit(fixture);

    http
      .expectOne(resetUrl)
      .flush(
        { title: 'An error occurred', detail: 'New Password cannot be old password' },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    fixture.detectChanges();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'New Password cannot be old password',
    );
    expect(el.querySelector('form')).not.toBeNull();
  });
});
