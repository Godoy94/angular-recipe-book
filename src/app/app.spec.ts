import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { RecipeBookStore } from './core/recipe-book.store';

describe('App shell', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('renders navigation in Portuguese and the TheMealDB credit', () => {
    const f = TestBed.createComponent(App);
    f.detectChanges();
    const text = (f.nativeElement as HTMLElement).textContent!;
    expect(text).toContain('Explorar');
    expect(text).toContain('Favoritos');
    expect(text).toContain('Minhas receitas');
    expect(text).toContain('Lista de compras');
    expect(text).toContain('em inglês');
  });

  it('shows counters for favorites and pending shopping items', () => {
    const store = TestBed.inject(RecipeBookStore);
    store.addCustomItem('Leite');
    store.saveUserRecipe(null, { name: 'X', category: '', area: '', imageUrl: '', servings: 1, tags: [], ingredients: [], instructions: [], youtubeUrl: '' });
    store.toggleFavorite(store.userRecipes()[0]);
    const f = TestBed.createComponent(App);
    f.detectChanges();
    const counts = Array.from((f.nativeElement as HTMLElement).querySelectorAll('.count')).map((c) => c.textContent?.trim());
    expect(counts).toEqual(['1', '1']);
  });
});
