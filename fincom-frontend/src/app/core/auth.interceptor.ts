import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { Auth } from '../auth';
import { API_BASE_URL } from './api-config';

/** Pages a guest may stay on after their session ends. */
const PUBLIC_PATHS = ['/dashboard', '/welcome', '/login', '/signup', '/forgot-password', '/reset-password'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_BASE_URL)) {
    return next(req);
  }

  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.getToken();
  if (!token) {
    return next(req);
  }

  const authorised = req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });

  return next(authorised).pipe(
    catchError((err: unknown) => {
      // The server no longer accepts this token: end the session cleanly.
      // /auth/* calls handle their own errors (wrong password, refresh).
      if (err instanceof HttpErrorResponse && err.status === 401 && !req.url.includes('/auth/')) {
        auth.logout();
        const path = router.url.split('?')[0];
        if (!PUBLIC_PATHS.includes(path)) {
          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        }
      }
      return throwError(() => err);
    })
  );
};
