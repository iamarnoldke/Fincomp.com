import { Component, PLATFORM_ID, computed, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

import { Auth } from './auth';
import { DashboardViewModel } from './dashboard/dashboard-view-model';
import { Dashboard } from './dashboard/dashboard';

@Component({
  selector: 'app-welcome-page',
  imports: [RouterLink],
  templateUrl: './welcome-page.html',
  styleUrl: './welcome-page.css',
})
export class WelcomePage {
  private readonly router = inject(Router);
  private readonly auth = inject(Auth);

  private readonly dashboard = inject(DashboardViewModel);
  readonly isLoggedIn = this.auth.isLoggedIn;
  readonly user = this.auth.user;

  readonly topRates = computed(() => this.dashboard.rateBars().slice(0, 4));
  readonly bankCount = this.dashboard.bankCount;
  readonly productsCompared = this.dashboard.productsCompared;
  readonly hasData = this.dashboard.hasData;

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID)) && !this.dashboard.hasData()) {
      this.dashboard.load()
    }
  }
  continueToApp(): void {
    this.router.navigate(['/dashboard']);
  }
}
