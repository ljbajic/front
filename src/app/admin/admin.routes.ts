import { Routes } from '@angular/router';

export const adminRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./admin-layout/admin-layout').then(module => module.AdminLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'recipe-types' },
      {
        path: 'recipe-types',
        loadComponent: () => import('./recipe-types/recipe-types').then(module => module.RecipeTypes),
      },
      {
        path: 'ingredient-categories',
        loadComponent: () =>
          import('./ingredient-categories/ingredient-categories').then(
            module => module.IngredientCategories,
          ),
      },
      {
        path: 'allergens',
        loadComponent: () => import('./allergens/allergens').then(module => module.Allergens),
      },
      {
        path: 'category-requests',
        loadComponent: () =>
          import('./category-requests/category-requests').then(
            module => module.CategoryRequests,
          ),
      },
      {
        path: 'content-reports',
        loadComponent: () =>
          import('./content-reports/content-reports').then(module => module.ContentReports),
      },
      { path: '**', redirectTo: 'recipe-types' },
    ],
  },
];
