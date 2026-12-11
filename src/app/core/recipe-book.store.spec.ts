import { TestBed } from '@angular/core/testing';
import { Recipe, UserRecipeInput } from './models';
import { RecipeBookStore } from './recipe-book.store';

const input = (name: string, ingredients: { name: string; measure: string }[] = []): UserRecipeInput => ({
  name,
  category: 'Sobremesa',
  area: 'Brazilian',
  imageUrl: '',
  servings: 4,
  tags: ['caseiro'],
  ingredients,
  instructions: ['Misture.', 'Asse.'],
  youtubeUrl: '',
});

function freshStore(): RecipeBookStore {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({});
  return TestBed.inject(RecipeBookStore);
}

describe('RecipeBookStore', () => {
  beforeEach(() => localStorage.clear());

  it('creates, updates and deletes user recipes', () => {
    const store = freshStore();
    const created = store.saveUserRecipe(null, input('Bolo'));
    expect(created.id.startsWith('user:')).toBe(true);
    expect(store.userRecipes()).toHaveLength(1);

    store.saveUserRecipe(created.id, { ...input('Bolo de fubá'), ingredients: [{ name: 'Fubá', measure: '2 xícaras' }, { name: '  ', measure: '' }] });
    expect(store.findUserRecipe(created.id)?.name).toBe('Bolo de fubá');
    expect(store.findUserRecipe(created.id)?.ingredients).toHaveLength(1);

    store.deleteUserRecipe(created.id);
    expect(store.userRecipes()).toHaveLength(0);
  });

  it('persists user recipes, favorites and shopping list in localStorage', () => {
    const store = freshStore();
    const created = store.saveUserRecipe(null, input('Pudim', [{ name: 'Leite', measure: '1 l' }]));
    store.toggleFavorite(created);
    store.addCustomItem('Guardanapo', '1 pct');
    TestBed.tick();

    const reloaded = freshStore();
    expect(reloaded.userRecipes().map((r) => r.name)).toEqual(['Pudim']);
    expect(reloaded.favorites().map((r) => r.name)).toEqual(['Pudim']);
    expect(reloaded.shoppingList().map((i) => i.name)).toEqual(['Guardanapo']);
  });

  it('toggles favorites and keeps them in sync when the recipe is edited or deleted', () => {
    const store = freshStore();
    const r = store.saveUserRecipe(null, input('Torta'));
    expect(store.toggleFavorite(r)).toBe(true);
    expect(store.isFavorite(r.id)).toBe(true);
    store.saveUserRecipe(r.id, input('Torta de limão'));
    expect(store.favorites()[0].name).toBe('Torta de limão');
    expect(store.toggleFavorite(r)).toBe(false);
    store.toggleFavorite(r);
    store.deleteUserRecipe(r.id);
    expect(store.favorites()).toHaveLength(0);
  });

  it('generates a shopping list from several recipes, scaling servings and merging ingredients', () => {
    const store = freshStore();
    const a: Recipe = store.saveUserRecipe(null, input('A', [{ name: 'Flour', measure: '2 cups' }, { name: 'Salt', measure: 'a pinch' }]));
    const b: Recipe = store.saveUserRecipe(null, input('B', [{ name: 'flour', measure: '1 cup' }, { name: 'Eggs', measure: '3' }]));

    store.addRecipesToShoppingList([
      { recipe: a, servings: 8 }, // x2
      { recipe: b, servings: 4 }, // x1
    ]);

    const list = store.shoppingList();
    expect(list).toHaveLength(3);
    const flour = list.find((i) => i.name.toLowerCase() === 'flour')!;
    expect(flour.quantity).toBe('5 cups');
    expect(flour.recipes).toEqual(['A', 'B']);
    expect(list.find((i) => i.name === 'Salt')?.quantity).toBe('a pinch');
  });

  it('checks, removes and clears shopping items', () => {
    const store = freshStore();
    store.addCustomItem('Leite');
    store.addCustomItem('Pão');
    const [milk, bread] = store.shoppingList();
    store.toggleShoppingItem(milk.id);
    expect(store.pendingShoppingCount()).toBe(1);
    store.clearCheckedItems();
    expect(store.shoppingList().map((i) => i.id)).toEqual([bread.id]);
    store.removeShoppingItem(bread.id);
    expect(store.shoppingList()).toHaveLength(0);
    store.addCustomItem('X');
    store.clearShoppingList();
    expect(store.shoppingList()).toHaveLength(0);
  });

  it('ignores empty custom items and survives corrupted localStorage', () => {
    localStorage.setItem('recipe-book:favorites', '{not json');
    const store = freshStore();
    expect(store.favorites()).toEqual([]);
    store.addCustomItem('   ');
    expect(store.shoppingList()).toHaveLength(0);
  });
});
