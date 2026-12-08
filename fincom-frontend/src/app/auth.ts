import { Injectable, signal, computed, inject, type WritableSignal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AuthApiService, type TokenResponse } from './auth-api.service';

export interface User {
  id: string;
  email: string;
  name: string;
}

const TOKEN_KEY = 'fincom.auth.token';
const USER_KEY  = 'fincom.auth.user';

/** True if the JWT's exp claim is in the past (or the token can't be read). */
export function isTokenExpired(token: string, nowMs: number = Date.now()): boolean {
  try {
    const part = token.split('.')[1];
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const exp = (JSON.parse(json) as { exp?: number }).exp;
    return typeof exp !== 'number' || exp * 1000 <= nowMs;
  } catch {
    return true;
  }
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly api = inject(AuthApiService);

  private currentUser: WritableSignal<User | null> = signal<User | null>(null);

  user = this.currentUser.asReadonly();

  isLoggedIn = computed(() => this.currentUser() !== null);

  constructor() {
    this.hydrate();
  }

  async login(email: string, password: string): Promise<User> {
    const response = await firstValueFrom(
      this.api.login({ email: email.trim().toLowerCase(), password })
    );
    return this.applySession(response);
  }


  async registerAccount(name: string, email: string, password: string): Promise<User> {
    const response = await firstValueFrom(
      this.api.register({
        full_name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      })
    );
    return this.applySession(response);
  }


  /** Asks the server to email a reset link. Returns its (always generic) message. */
  async requestPasswordReset(email: string): Promise<string> {
    const response = await firstValueFrom(
      this.api.forgotPassword({ email: email.trim().toLowerCase() })
    );
    return response.message;
  }

  async resetPassword(token: string, newPassword: string): Promise<string> {
    const response = await firstValueFrom(
      this.api.resetPassword({ token, new_password: newPassword })
    );
    return response.message;
  }

  /**
   * Swaps the stored token for a fresh one (another 30 days). Called once
   * when the app starts, so anyone who keeps using Fincomp stays signed in
   * on this device and never has to log in again. If the server rejects
   * the token (expired, or the account was removed) the session is cleared
   * and the visitor simply carries on as a guest.
   */
  async refreshSession(): Promise<void> {
    if (!this.getToken()) return;
    try {
      const response = await firstValueFrom(this.api.refresh());
      this.applySession(response);
    } catch (caught) {
      if ((caught as { status?: number })?.status === 401) {
        this.logout();
      }
      // Any other failure (offline, server waking up) keeps the session.
    }
  }

  logout(): void {
    this.currentUser.set(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // Storage unavailable — nothing else to do.
    }
  }

  /** Retrieve the stored JWT (used by HTTP interceptors / auth guard). */
  getToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private applySession(response: TokenResponse): User {
    const user: User = {
      id:    response.user.id,
      email: response.user.email,
      name:  response.user.full_name,
    };
    this.currentUser.set(user);
    this.persist(response.access_token, user);
    return user;
  }

  private hydrate(): void {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const raw   = localStorage.getItem(USER_KEY);
      if (token && raw && !isTokenExpired(token)) {
        this.currentUser.set(JSON.parse(raw) as User);
      } else if (token) {
        // Expired token left over from an old visit: drop it so the app
        // shows the guest view instead of a broken "signed-in" one.
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
    } catch {
      this.currentUser.set(null);
    }
  }

  private persist(token: string, user: User): void {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {

    }
  }
}
