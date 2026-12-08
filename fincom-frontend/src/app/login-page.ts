import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Auth } from './auth';
import { safeReturnUrl } from './auth.guard';
import { AuthLayout } from './auth-ui/auth-layout';
import { PasswordField } from './auth-ui/password-field';

@Component({
  selector: 'app-login-page',
  imports: [FormsModule, RouterLink, AuthLayout, PasswordField],
  templateUrl: './login-page.html',
})
export class LoginPage {
  private readonly router = inject(Router);
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);

  readonly returnUrl = safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));

  readonly returnParams = this.returnUrl === '/dashboard' ? {} : { returnUrl: this.returnUrl };

  constructor() {
    if (this.auth.isLoggedIn()) {
      this.router.navigateByUrl(this.returnUrl);
    }
  }

  email    = '';
  password = '';
  error    = signal('');
  loading  = signal(false);

  async submit(): Promise<void> {
    this.error.set('');

    const trimmedEmail = this.email.trim();
    if (!trimmedEmail || !this.password.trim()) {
      this.error.set('Please enter both your email and password.');
      return;
    }

    this.loading.set(true);
    try {
      await this.auth.login(trimmedEmail, this.password);
      this.router.navigateByUrl(this.returnUrl);
    } catch (caught) {
      this.error.set(caught instanceof Error ? caught.message : 'Unable to sign you in right now.');
    } finally {
      this.loading.set(false);
    }
  }
}
