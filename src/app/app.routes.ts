import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'Explorar · Livro de Receitas', loadComponent: () => import('./features/browse/browse-page').then((m) => m.BrowsePage) },
  { path: 'receita/:id', title: 'Receita · Livro de Receitas', loadComponent: () => import('./features/detail/recipe-detail-page').then((m) => m.RecipeDetailPage) },
  { path: 'favoritos', title: 'Favoritos · Livro de Receitas', loadComponent: () => import('./features/favorites/favorites-page').then((m) => m.FavoritesPage) },
  { path: 'minhas-receitas', title: 'Minhas receitas · Livro de Receitas', loadComponent: () => import('./features/my-recipes/my-recipes-page').then((m) => m.MyRecipesPage) },
  { path: 'minhas-receitas/nova', title: 'Nova receita · Livro de Receitas', loadComponent: () => import('./features/my-recipes/recipe-form-page').then((m) => m.RecipeFormPage) },
  { path: 'minhas-receitas/:id/editar', title: 'Editar receita · Livro de Receitas', loadComponent: () => import('./features/my-recipes/recipe-form-page').then((m) => m.RecipeFormPage) },
  { path: 'lista-de-compras', title: 'Lista de compras · Livro de Receitas', loadComponent: () => import('./features/shopping/shopping-page').then((m) => m.ShoppingPage) },
  { path: '**', redirectTo: '' },
];
