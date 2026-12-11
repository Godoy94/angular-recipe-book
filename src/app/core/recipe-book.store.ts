import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Recipe, ShoppingItem, UserRecipeInput } from './models';
import { addMeasures, scaleMeasure } from './quantity';
import { StorageService } from './storage';

export interface SelectedRecipe {
  recipe: Recipe;
  servings: number;
}

/**
 * Estado do usuário com Signals e persistência em localStorage:
 * receitas próprias, favoritos e lista de compras.
 */
@Injectable({ providedIn: 'root' })
export class RecipeBookStore {
  private readonly storage = inject(StorageService);

  readonly userRecipes = signal<Recipe[]>(this.storage.read<Recipe[]>('user-recipes', []));
  readonly favorites = signal<Recipe[]>(this.storage.read<Recipe[]>('favorites', []));
  readonly shoppingList = signal<ShoppingItem[]>(this.storage.read<ShoppingItem[]>('shopping-list', []));

  readonly favoriteIds = computed(() => new Set(this.favorites().map((r) => r.id)));
  readonly pendingShoppingCount = computed(() => this.shoppingList().filter((i) => !i.checked).length);

  constructor() {
    effect(() => this.storage.write('user-recipes', this.userRecipes()));
    effect(() => this.storage.write('favorites', this.favorites()));
    effect(() => this.storage.write('shopping-list', this.shoppingList()));
  }

  // ---------- Favoritos ----------

  isFavorite(id: string) {
    return this.favoriteIds().has(id);
  }

  toggleFavorite(recipe: Recipe): boolean {
    const exists = this.isFavorite(recipe.id);
    this.favorites.update((list) => (exists ? list.filter((r) => r.id !== recipe.id) : [recipe, ...list]));
    return !exists;
  }

  // ---------- Minhas receitas ----------

  findUserRecipe(id: string): Recipe | undefined {
    return this.userRecipes().find((r) => r.id === id);
  }

  saveUserRecipe(id: string | null, input: UserRecipeInput): Recipe {
    const clean: UserRecipeInput = {
      ...input,
      name: input.name.trim(),
      ingredients: input.ingredients.filter((i) => i.name.trim()).map((i) => ({ name: i.name.trim(), measure: i.measure.trim() })),
      instructions: input.instructions.map((s) => s.trim()).filter(Boolean),
    };
    if (id) {
      const current = this.findUserRecipe(id);
      if (current) {
        const updated: Recipe = { ...current, ...clean };
        this.userRecipes.update((list) => list.map((r) => (r.id === id ? updated : r)));
        // mantém os favoritos sincronizados com a versão editada
        this.favorites.update((list) => list.map((r) => (r.id === id ? updated : r)));
        return updated;
      }
    }
    const created: Recipe = {
      ...clean,
      id: `user:${crypto.randomUUID()}`,
      source: 'user',
      createdAt: new Date().toISOString(),
    };
    this.userRecipes.update((list) => [created, ...list]);
    return created;
  }

  deleteUserRecipe(id: string) {
    this.userRecipes.update((list) => list.filter((r) => r.id !== id));
    this.favorites.update((list) => list.filter((r) => r.id !== id));
  }

  // ---------- Lista de compras ----------

  /** Adiciona os ingredientes das receitas, somando medidas compatíveis do mesmo ingrediente. */
  addRecipesToShoppingList(selected: SelectedRecipe[]) {
    this.shoppingList.update((current) => {
      const items = current.map((i) => ({ ...i, recipes: [...i.recipes] }));
      for (const { recipe, servings } of selected) {
        const factor = recipe.servings > 0 ? servings / recipe.servings : 1;
        for (const ing of recipe.ingredients) {
          const key = normalizeName(ing.name);
          const measure = scaleMeasure(ing.measure, factor);
          const existing = items.find((i) => normalizeName(i.name) === key);
          if (existing) {
            existing.quantity = addMeasures(existing.quantity, measure);
            if (!existing.recipes.includes(recipe.name)) existing.recipes.push(recipe.name);
          } else {
            items.push({
              id: `${key}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: capitalize(ing.name.trim()),
              quantity: measure,
              recipes: [recipe.name],
              checked: false,
            });
          }
        }
      }
      return items;
    });
  }

  addCustomItem(name: string, quantity = '') {
    const trimmed = name.trim();
    if (!trimmed) return;
    this.shoppingList.update((list) => [
      ...list,
      { id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: capitalize(trimmed), quantity: quantity.trim(), recipes: [], checked: false },
    ]);
  }

  toggleShoppingItem(id: string) {
    this.shoppingList.update((list) => list.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)));
  }

  removeShoppingItem(id: string) {
    this.shoppingList.update((list) => list.filter((i) => i.id !== id));
  }

  clearCheckedItems() {
    this.shoppingList.update((list) => list.filter((i) => !i.checked));
  }

  clearShoppingList() {
    this.shoppingList.set([]);
  }
}

export function normalizeName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function capitalize(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
