import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { authGuard, safeReturnUrl } from './auth.guard';
import { Auth } from './auth';

describe('authGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  });

  const run = (url: string) =>
    TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot)
    );

  it('sends guests to sign-up and remembers where they were going', () => {
    const result = run('/insurance') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/signup?returnUrl=%2Finsurance');
  });

  it('lets signed-in users through', () => {
    const auth = TestBed.inject(Auth);
    vi.spyOn(auth, 'isLoggedIn').mockReturnValue(true);
    vi.spyOn(auth, 'getToken').mockReturnValue('token');
    expect(run('/insurance')).toBe(true);
  });

  it('only accepts same-site return URLs', () => {
    expect(safeReturnUrl('/loans')).toBe('/loans');
    expect(safeReturnUrl('//evil.com')).toBe('/dashboard');
    expect(safeReturnUrl('https://evil.com')).toBe('/dashboard');
    expect(safeReturnUrl(null)).toBe('/dashboard');
  });
});