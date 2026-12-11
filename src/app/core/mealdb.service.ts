import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, shareReplay, throwError } from 'rxjs';
import { CategoryInfo, MealDbMeal, Recipe, RecipeSummary } from './models';
import { API_PREFIX, mapCategory, mapMeal, mapSummary } from './themealdb.mapper';

export const MEALDB_BASE = 'https://www.themealdb.com/api/json/v1/1';

interface MealsResponse {
  meals: MealDbMeal[] | null;
}
interface CategoriesResponse {
  categories: Record<string, string>[];
}

/** Mensagem amigável para erros de rede ou HTTP. */
export function describeHttpError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Sem conexão com a TheMealDB. Verifique sua internet e tente novamente.';
    return `A TheMealDB respondeu com erro ${error.status}. Tente novamente em instantes.`;
  }
  return 'Ocorreu um erro inesperado ao buscar as receitas.';
}

/**
 * Cliente da TheMealDB (API pública sem chave) com cache em memória por URL:
 * a mesma consulta feita de novo durante a sessão não refaz a requisição.
 */
@Injectable({ providedIn: 'root' })
export class MealDbService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, Observable<unknown>>();

  private get<T>(path: string): Observable<T> {
    const url = `${MEALDB_BASE}/${path}`;
    let cached = this.cache.get(url) as Observable<T> | undefined;
    if (!cached) {
      cached = this.http.get<T>(url).pipe(
        catchError((error: unknown) => {
          this.cache.delete(url);
          return throwError(() => error);
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
      this.cache.set(url, cached);
    }
    return cached;
  }

  clearCache() {
    this.cache.clear();
  }

  /** Descarta uma URL específica do cache (ex.: "me surpreenda"). */
  private fresh<T>(path: string): Observable<T> {
    this.cache.delete(`${MEALDB_BASE}/${path}`);
    return this.get<T>(path);
  }

  categories(): Observable<CategoryInfo[]> {
    return this.get<CategoriesResponse>('categories.php').pipe(map((r) => (r.categories ?? []).map(mapCategory)));
  }

  areas(): Observable<string[]> {
    return this.get<MealsResponse>('list.php?a=list').pipe(
      map((r) => {
        const names = new Set((r.meals ?? []).map((m) => (m['strArea'] ?? '').trim()).filter(Boolean));
        return [...names].sort((a, b) => a.localeCompare(b, 'en'));
      }),
    );
  }

  byCategory(category: string): Observable<RecipeSummary[]> {
    return this.get<MealsResponse>(`filter.php?c=${encodeURIComponent(category)}`).pipe(map((r) => (r.meals ?? []).map(mapSummary)));
  }

  byArea(area: string): Observable<RecipeSummary[]> {
    return this.get<MealsResponse>(`filter.php?a=${encodeURIComponent(area)}`).pipe(map((r) => (r.meals ?? []).map(mapSummary)));
  }

  search(term: string): Observable<RecipeSummary[]> {
    return this.get<MealsResponse>(`search.php?s=${encodeURIComponent(term.trim())}`).pipe(map((r) => (r.meals ?? []).map(mapSummary)));
  }

  random(): Observable<Recipe | null> {
    return this.fresh<MealsResponse>('random.php').pipe(map((r) => (r.meals?.[0] ? mapMeal(r.meals[0]) : null)));
  }

  /** Busca uma receita pelo id da TheMealDB (sem o prefixo `api:`). */
  lookup(rawId: string): Observable<Recipe | null> {
    const id = rawId.startsWith(API_PREFIX) ? rawId.slice(API_PREFIX.length) : rawId;
    return this.get<MealsResponse>(`lookup.php?i=${encodeURIComponent(id)}`).pipe(map((r) => (r.meals?.[0] ? mapMeal(r.meals[0]) : null)));
  }
}
