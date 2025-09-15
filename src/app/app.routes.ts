import { Routes } from '@angular/router';
import { AuthRedirectComponent } from './auth-redirect/auth-redirect.component';

export const routes: Routes = [
  { path: 'auth-redirect', component: AuthRedirectComponent },
  { path: '**', redirectTo: 'auth-redirect' }
];
