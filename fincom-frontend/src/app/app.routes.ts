import { Routes } from '@angular/router';
import { authGuard } from './auth.guard';
import { Layout } from './layout/layout';

export const routes: Routes = [
  // The dashboard is the public front door: no account needed to look around.
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'welcome', loadComponent: () => import('./welcome-page').then((m) => m.WelcomePage) },
  { path: 'login', loadComponent: () => import('./login-page').then((m) => m.LoginPage) },
  { path: 'forgot-password', loadComponent: () => import('./forgot-password-page').then((m) => m.ForgotPasswordPage) },
  { path: 'reset-password', loadComponent: () => import('./reset-password-page').then((m) => m.ResetPasswordPage) },
  { path: 'signup', loadComponent: () => import('./signup-page').then((m) => m.SignupPage) },
  {
    path: '',
    component: Layout,
    children: [
      { path: 'dashboard', loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard) },

      // These tools need an account; guests are sent to sign-up first.
      { path: 'compare', canActivate: [authGuard], loadComponent: () => import('./loans/loans').then((m) => m.Loans) },
      { path: 'loans', canActivate: [authGuard], loadComponent: () => import('./loans/loans').then((m) => m.Loans) },
      { path: 'accounts', canActivate: [authGuard], loadComponent: () => import('./accounts/accounts').then((m) => m.Accounts) },
      { path: 'credit-score', canActivate: [authGuard], loadComponent: () => import('./credit-score/credit-score').then((m) => m.CreditScore) },
      { path: 'insurance', canActivate: [authGuard], loadComponent: () => import('./insurance/insurance').then((m) => m.Insurance) },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
