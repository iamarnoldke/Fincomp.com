import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from './auth';

/**
 * Protects the tools that need an account (compare loans, accounts,
 * insurance, credit score). Guests are sent to sign-up, and returnUrl
 * brings them straight back to the page they wanted afterwards.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth   = inject(Auth);
  const router = inject(Router);

  return auth.isLoggedIn() && !!auth.getToken()
    ? true
    : router.createUrlTree(['/signup'], { queryParams: { returnUrl: state.url } });
};

/** Only allows same-site paths, so returnUrl can't send people elsewhere. */
export function safeReturnUrl(value: string | null | undefined): string {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/dashboard';
}
