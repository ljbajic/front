import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { UserProfile } from './pages/profile/profile';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { ChangePassword } from './pages/change-password/change-password';
import { ForgotPassword } from './pages/forgot-password/forgot-password';
import { ResetPassword } from './pages/reset-password/reset-password';
import { adminGuard } from './admin/admin.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: Home },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'forgotPassword', component: ForgotPassword },
  { path: 'resetPassword', component: ResetPassword },
  { path: 'change-password', component: ChangePassword },
  { path: 'profile/:username', component: UserProfile },
  {
    path: 'explore',
    loadComponent: () => import('./pages/explore/explore').then(module => module.Explore),
  },
  {
    path: 'notifications',
    loadComponent: () =>
      import('./pages/notifications/notifications').then(module => module.Notifications),
  },
  {
    path: 'category-requests',
    loadComponent: () =>
      import('./pages/my-category-requests/my-category-requests').then(
        module => module.MyCategoryRequests,
      ),
  },
  {
    path: 'recipes/new',
    loadComponent: () =>
      import('./pages/recipe-editor/recipe-editor').then(module => module.RecipeEditor),
  },
  {
    path: 'recipe/:id',
    redirectTo: 'recipes/:id',
    pathMatch: 'full',
  },
  {
    path: 'recipes/:id',
    loadComponent: () =>
      import('./pages/recipe-detail/recipe-detail').then(module => module.RecipeDetail),
  },
  {
    path: 'recipes/:id/edit',
    loadComponent: () =>
      import('./pages/recipe-editor/recipe-editor').then(module => module.RecipeEditor),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () => import('./admin/admin.routes').then(module => module.adminRoutes),
  },
  {
  path: 'my-reports',
  loadComponent: () =>
      import('./pages/my-reports/my-reports').then(module => module.MyReports),
  },
  { path: '**', redirectTo: '' },
];
