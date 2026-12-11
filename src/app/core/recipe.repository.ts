import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { MealDbService } from './mealdb.service';
import { Recipe } from './models';
import { RecipeBookStore } from './recipe-book.store';

/** Resolve uma receita pelo id unificado (`api:*` ou `user:*`). */
@Injectable({ providedIn: 'root' })
export class RecipeRepository {
  private readonly api = inject(MealDbService);
  private readonly store = inject(RecipeBookStore);

  getById(id: string): Observable<Recipe | null> {
    if (id.startsWith('user:')) return of(this.store.findUserRecipe(id) ?? null);
    return this.api.lookup(id);
  }
}
