import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ARRABIATA, SUMMARY } from '../testing/meal-fixtures';
import { MEALDB_BASE, MealDbService, describeHttpError } from './mealdb.service';

describe('MealDbService', () => {
  let service: MealDbService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(MealDbService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('searches by name and maps summaries', async () => {
    const result = firstValueFrom(service.search('arrabiata'));
    http.expectOne(`${MEALDB_BASE}/search.php?s=arrabiata`).flush({ meals: [SUMMARY] });
    expect(await result).toEqual([{ id: 'api:52771', name: 'Spicy Arrabiata Penne', imageUrl: 'thumb.jpg', category: undefined, area: undefined }]);
  });

  it('treats { meals: null } as an empty list', async () => {
    const result = firstValueFrom(service.search('zzzz'));
    http.expectOne(`${MEALDB_BASE}/search.php?s=zzzz`).flush({ meals: null });
    expect(await result).toEqual([]);
  });

  it('caches GET responses so the same URL is requested once', async () => {
    const a = firstValueFrom(service.byCategory('Seafood'));
    http.expectOne(`${MEALDB_BASE}/filter.php?c=Seafood`).flush({ meals: [SUMMARY] });
    await a;
    const b = await firstValueFrom(service.byCategory('Seafood'));
    http.expectNone(`${MEALDB_BASE}/filter.php?c=Seafood`);
    expect(b).toHaveLength(1);
  });

  it('deduplicates concurrent requests', async () => {
    const a = firstValueFrom(service.byArea('Italian'));
    const b = firstValueFrom(service.byArea('Italian'));
    http.expectOne(`${MEALDB_BASE}/filter.php?a=Italian`).flush({ meals: [] });
    await Promise.all([a, b]);
  });

  it('does not cache errors and allows retrying', async () => {
    const failed = firstValueFrom(service.categories()).catch((e) => e);
    http.expectOne(`${MEALDB_BASE}/categories.php`).flush('down', { status: 503, statusText: 'Service Unavailable' });
    expect((await failed).status).toBe(503);

    const retry = firstValueFrom(service.categories());
    http.expectOne(`${MEALDB_BASE}/categories.php`).flush({ categories: [{ strCategory: 'Beef' }] });
    expect((await retry)[0].name).toBe('Beef');
  });

  it('always fetches a fresh random recipe', async () => {
    const a = firstValueFrom(service.random());
    http.expectOne(`${MEALDB_BASE}/random.php`).flush({ meals: [ARRABIATA] });
    expect((await a)?.id).toBe('api:52771');
    const b = firstValueFrom(service.random());
    http.expectOne(`${MEALDB_BASE}/random.php`).flush({ meals: [ARRABIATA] });
    await b;
  });

  it('looks up a recipe by id, with or without the api: prefix', async () => {
    const a = firstValueFrom(service.lookup('api:52771'));
    http.expectOne(`${MEALDB_BASE}/lookup.php?i=52771`).flush({ meals: [ARRABIATA] });
    expect((await a)?.ingredients).toHaveLength(3);
  });

  it('deduplicates the area list', async () => {
    const a = firstValueFrom(service.areas());
    http.expectOne(`${MEALDB_BASE}/list.php?a=list`).flush({ meals: [{ strArea: 'Italian' }, { strArea: 'Brazilian' }, { strArea: 'Italian' }, { strArea: '' }] });
    expect(await a).toEqual(['Brazilian', 'Italian']);
  });

  it('describes network and HTTP errors in Portuguese', () => {
    expect(describeHttpError({ status: 0 } as never)).toMatch(/erro|inesperado/i);
  });
});
