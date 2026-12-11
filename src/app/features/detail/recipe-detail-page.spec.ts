import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MEALDB_BASE } from '../../core/mealdb.service';
import { RecipeBookStore } from '../../core/recipe-book.store';
import { qa, q } from '../../testing/dom';
import { ARRABIATA } from '../../testing/meal-fixtures';
import { RecipeDetailPage } from './recipe-detail-page';

describe('RecipeDetailPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function setupApi() {
    const fixture = TestBed.createComponent(RecipeDetailPage);
    fixture.componentRef.setInput('id', 'api:52771');
    fixture.detectChanges();
    http.expectOne(`${MEALDB_BASE}/lookup.php?i=52771`).flush({ meals: [ARRABIATA] });
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  const measures = (f: ReturnType<typeof TestBed.createComponent>) => qa(f, '.ingredients__measure').map((e) => e.textContent?.trim());

  it('shows ingredients, steps and the YouTube link', async () => {
    const fixture = await setupApi();
    expect(q(fixture, 'h1')?.textContent).toContain('Spicy Arrabiata Penne');
    expect(qa(fixture, '.ingredients li')).toHaveLength(3);
    expect(qa(fixture, '.steps li').map((li) => li.textContent?.trim())).toEqual(['Boil the pasta.', 'Make the sauce.', 'Serve.']);
    expect(q<HTMLAnchorElement>(fixture, 'a[href*="youtube"]')?.target).toBe('_blank');
    expect(measures(fixture)).toEqual(['1 pound', '1/4 cup', '3 cloves']);
  });

  it('scales ingredient quantities when servings change', async () => {
    const fixture = await setupApi();
    const plus = q<HTMLButtonElement>(fixture, '[aria-label="Aumentar porções"]')!;
    plus.click();
    plus.click();
    fixture.detectChanges();
    expect(q(fixture, '.scaler__value')?.textContent?.trim()).toBe('6');
    expect(measures(fixture)).toEqual(['1 ½ pound', '⅜ cup', '4 ½ cloves']);

    q<HTMLButtonElement>(fixture, '[aria-label="Diminuir porções"]')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>(fixture, '.scaler .btn')!.click(); // redefinir
    fixture.detectChanges();
    expect(q(fixture, '.scaler__value')?.textContent?.trim()).toBe('4');
    expect(measures(fixture)).toEqual(['1 pound', '1/4 cup', '3 cloves']);
  });

  it('toggles favorite and adds scaled ingredients to the shopping list', async () => {
    const fixture = await setupApi();
    const store = TestBed.inject(RecipeBookStore);
    qa<HTMLButtonElement>(fixture, '.detail__actions button')[0].click();
    expect(store.isFavorite('api:52771')).toBe(true);

    q<HTMLButtonElement>(fixture, '[aria-label="Aumentar porções"]')!.click();
    qa<HTMLButtonElement>(fixture, '.detail__actions button')[1].click();
    const list = store.shoppingList();
    expect(list).toHaveLength(3);
    expect(list[0].quantity).toBe('1 ¼ pound');
  });

  it('shows an error state when the API fails', async () => {
    const fixture = TestBed.createComponent(RecipeDetailPage);
    fixture.componentRef.setInput('id', 'api:1');
    fixture.detectChanges();
    http.expectOne(`${MEALDB_BASE}/lookup.php?i=1`).error(new ProgressEvent('error'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(q(fixture, '.state--error')).not.toBeNull();
  });

  it('shows "not found" for unknown recipes', async () => {
    const fixture = TestBed.createComponent(RecipeDetailPage);
    fixture.componentRef.setInput('id', 'api:404');
    fixture.detectChanges();
    http.expectOne(`${MEALDB_BASE}/lookup.php?i=404`).flush({ meals: null });
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Receita não encontrada');
  });

  it('loads a user recipe from local state without calling the API', async () => {
    const store = TestBed.inject(RecipeBookStore);
    const mine = store.saveUserRecipe(null, { name: 'Bolo', category: '', area: '', imageUrl: '', servings: 2, tags: [], ingredients: [{ name: 'Ovos', measure: '2' }], instructions: ['Asse'], youtubeUrl: '' });
    const fixture = TestBed.createComponent(RecipeDetailPage);
    fixture.componentRef.setInput('id', mine.id);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(q(fixture, 'h1')?.textContent).toContain('Bolo');
    expect(q(fixture, '.chip--mine')).not.toBeNull();
  });
});
