import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { guestGuard } from './guards/guest.guard';

export const routes: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./register/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'disclaimer',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./disclaimer/disclaimer.page').then((m) => m.DisclaimerPage),
  },
  {
    path: 'friends',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./friends/friends.page').then((m) => m.FriendsPage),
  },
  {
    path: 'friend-profile',
    loadComponent: () =>
      import('./friend-profile/friend-profile.page').then(
        (m) => m.FriendProfilePage,
      ),
  },
  {
    path: 'user/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./friend-profile/friend-profile.page').then(
        (m) => m.FriendProfilePage,
      ),
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./settings/settings.page').then((m) => m.SettingsPage),
  },
];
