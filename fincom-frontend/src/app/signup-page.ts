import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Auth } from './auth';
import { safeReturnUrl } from './auth.guard';
import { AuthLayout } from './auth-ui/auth-layout';
import { PasswordField } from './auth-ui/password-field';

const MIN_PASSWORD_LENGTH = 8;

/** Friendly name for the tool a guest was trying to open. */
const FEATURE_NAMES: Record<string, string> = {
  '/compare': 'compare loans',
  '/loans': 'compare loans',
  '/accounts': 'compare accounts',
  '/insurance': 'compare insurance',
  '/credit-score': 'check your credit score',
};

@Component({
  selector: 'app-signup-page',
  imports: [FormsModule, RouterLink, AuthLayout, PasswordField],
  templateUrl: './signup-page.html',
})
export class SignupPage {
  private readonly router = inject(Router);
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);

  /** Where to go after signing in: the page the visitor wanted, else the dashboard. */
  readonly returnUrl = safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
  /** Passed on to the login/sign-up switch link so the destination isn't lost. */
  readonly returnParams = this.returnUrl === '/dashboard' ? {} : { returnUrl: this.returnUrl };
  /** e.g. "compare loans", when a guest was sent here from a locked tool. */
  readonly feature = computed(() => FEATURE_NAMES[this.returnUrl.split('?')[0]] ?? null);

  constructor() {
    if (this.auth.isLoggedIn()) {
      this.router.navigateByUrl(this.returnUrl);
    }
  }

  name     = '';
  email    = '';
  password = '';
  error    = signal('');
  loading  = signal(false);

  async submit(): Promise<void> {
    this.error.set('');

    const trimmedName  = this.name.trim();
    const trimmedEmail = this.email.trim();
    if (!trimmedName || !trimmedEmail || !this.password.trim()) {
      this.error.set('Please complete all fields to create your account.');
      return;
    }
    if (this.password.length < MIN_PASSWORD_LENGTH) {
      this.error.set(`Your password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    this.loading.set(true);
    try {
      await this.auth.registerAccount(trimmedName, trimmedEmail, this.password);
      this.router.navigateByUrl(this.returnUrl);
    } catch (caught) {
      this.error.set(caught instanceof Error ? caught.message : 'Unable to create your account.');
    } finally {
      this.loading.set(false);
    }
  }
}