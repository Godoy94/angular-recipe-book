import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MEALDB_BASE } from '../../core/mealdb.service';
import { RecipeBookStore } from '../../core/recipe-book.store';
import { qa, q, type } from '../../testing/dom';
import { BrowsePage } from './browse-page';

const meal = (id: string, name: string, extra: Record<string, string> = {}) => ({ idMeal: id, strMeal: name, strMealThumb: `${id}.jpg`, ...extra });

describe('BrowsePage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function setup() {
    const fixture = TestBed.createComponent(BrowsePage);
    fixture.detectChanges();
    http.expectOne(`${MEALDB_BASE}/categories.php`).flush({ categories: [{ strCategory: 'Beef' }, { strCategory: 'Seafood' }] });
    http.expectOne(`${MEALDB_BASE}/list.php?a=list`).flush({ meals: [{ strArea: 'Italian' }] });
    http.expectOne(`${MEALDB_BASE}/filter.php?c=Chicken`).flush({ meals: [meal('1', 'Chicken Curry'), meal('2', 'Chicken Soup')] });
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('loads the featured category on start and renders the card grid', async () => {
    const fixture = await setup();
    expect(qa(fixture, '.recipe-card')).toHaveLength(2);
    expect(q(fixture, '.results-head h2')?.textContent).toContain('Chicken');
    expect(qa(fixture, '.chip--btn').map((c) => c.textContent?.trim())).toEqual(['Todas', 'Beef', 'Seafood']);
  });

  it('filters by category when a chip is clicked', async () => {
    const fixture = await setup();
    qa<HTMLButtonElement>(fixture, '.chip--btn').find((b) => b.textContent?.trim() === 'Seafood')!.click();
    fixture.detectChanges();
    http.expectOne(`${MEALDB_BASE}/filter.php?c=Seafood`).flush({ meals: [meal('3', 'Fish Pie')] });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(qa(fixture, '.recipe-card')).toHaveLength(1);
    expect(q(fixture, '.recipe-card h3')?.textContent).toContain('Fish Pie');
  });

  it('debounces the search input', async () => {
    const fixture = await setup();
    type(fixture, '#q', 'pas');
    type(fixture, '#q', 'pasta');
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 150));
    http.expectNone(`${MEALDB_BASE}/search.php?s=pas`);
    http.expectNone(`${MEALDB_BASE}/search.php?s=pasta`);
    await new Promise((r) => setTimeout(r, 450));
    fixture.detectChanges();
    http.expectOne(`${MEALDB_BASE}/search.php?s=pasta`).flush({ meals: [meal('9', 'Pasta Bolognese')] });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(q(fixture, '.recipe-card h3')?.textContent).toContain('Pasta Bolognese');
    expect(q(fixture, '.results-head h2')?.textContent).toContain('pasta');
  });

  it('shows an error with a retry button and recovers', async () => {
    const fixture = TestBed.createComponent(BrowsePage);
    fixture.detectChanges();
    http.expectOne(`${MEALDB_BASE}/categories.php`).flush({});
    http.expectOne(`${MEALDB_BASE}/list.php?a=list`).flush({});
    http.expectOne(`${MEALDB_BASE}/filter.php?c=Chicken`).flush('boom', { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(q(fixture, '.state--error')?.textContent).toContain('erro 500');

    q<HTMLButtonElement>(fixture, '.state--error .btn')!.click();
    fixture.detectChanges();
    http.expectOne(`${MEALDB_BASE}/filter.php?c=Chicken`).flush({ meals: [meal('1', 'Chicken Curry')] });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(qa(fixture, '.recipe-card')).toHaveLength(1);
  });

  it('shows an empty state when nothing matches', async () => {
    const fixture = await setup();
    qa<HTMLButtonElement>(fixture, '.chip--btn').find((b) => b.textContent?.trim() === 'Beef')!.click();
    fixture.detectChanges();
    http.expectOne(`${MEALDB_BASE}/filter.php?c=Beef`).flush({ meals: null });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(q(fixture, '.state')?.textContent).toContain('Nenhuma receita encontrada');
  });

  it('favorites a recipe from the card, storing its full details', async () => {
    const fixture = await setup();
    const store = TestBed.inject(RecipeBookStore);
    qa<HTMLButtonElement>(fixture, '.fav-btn')[0].click();
    http.expectOne(`${MEALDB_BASE}/lookup.php?i=1`).flush({ meals: [meal('1', 'Chicken Curry', { strIngredient1: 'Chicken', strMeasure1: '500g' })] });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(store.favorites()).toHaveLength(1);
    expect(store.favorites()[0].ingredients).toEqual([{ name: 'Chicken', measure: '500g' }]);
    expect(qa(fixture, '.fav-btn')[0].getAttribute('aria-pressed')).toBe('true');
  });
});
