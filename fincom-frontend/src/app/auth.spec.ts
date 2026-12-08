import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { Auth, isTokenExpired } from './auth';
import { API_BASE_URL } from './core/api-config';

/** Builds an unsigned JWT-shaped string with the given exp (seconds). */
function fakeToken(expSeconds: number): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  return `${b64({ alg: 'HS256' })}.${b64({ sub: 'u1', exp: expSeconds })}.sig`;
}

const USER = { id: 'u1', email: 't@x.com', name: 'Tracy' };

describe('Auth', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('should be created', () => {
    expect(TestBed.inject(Auth)).toBeTruthy();
  });

  it('reads the expiry out of a token', () => {
    const now = Date.now();
    expect(isTokenExpired(fakeToken(now / 1000 + 3600), now)).toBe(false);
    expect(isTokenExpired(fakeToken(now / 1000 - 1), now)).toBe(true);
    expect(isTokenExpired('not-a-token', now)).toBe(true);
  });

  it('keeps a returning visitor signed in while their token is valid', () => {
    localStorage.setItem('fincom.auth.token', fakeToken(Date.now() / 1000 + 86400));
    localStorage.setItem('fincom.auth.user', JSON.stringify(USER));
    expect(TestBed.inject(Auth).isLoggedIn()).toBe(true);
  });

  it('treats an expired token as a guest and clears it', () => {
    localStorage.setItem('fincom.auth.token', fakeToken(Date.now() / 1000 - 60));
    localStorage.setItem('fincom.auth.user', JSON.stringify(USER));
    const auth = TestBed.inject(Auth);
    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('fincom.auth.token')).toBeNull();
  });

  it('refreshSession stores the renewed token', async () => {
    localStorage.setItem('fincom.auth.token', fakeToken(Date.now() / 1000 + 60));
    localStorage.setItem('fincom.auth.user', JSON.stringify(USER));
    const auth = TestBed.inject(Auth);
    const http = TestBed.inject(HttpTestingController);

    const fresh = fakeToken(Date.now() / 1000 + 30 * 86400);
    const done = auth.refreshSession();
    http.expectOne(`${API_BASE_URL}/auth/refresh`).flush({
      access_token: fresh, token_type: 'bearer', user: { id: 'u1', email: 't@x.com', full_name: 'Tracy' },
    });
    await done;
    expect(auth.getToken()).toBe(fresh);
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('refreshSession signs out when the server rejects the token', async () => {
    localStorage.setItem('fincom.auth.token', fakeToken(Date.now() / 1000 + 60));
    localStorage.setItem('fincom.auth.user', JSON.stringify(USER));
    const auth = TestBed.inject(Auth);
    const http = TestBed.inject(HttpTestingController);

    const done = auth.refreshSession();
    http.expectOne(`${API_BASE_URL}/auth/refresh`).flush({ detail: 'expired' }, { status: 401, statusText: 'Unauthorized' });
    await done;
    expect(auth.isLoggedIn()).toBe(false);
  });
});