import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { describeHttpError, MealDbService } from '../../core/mealdb.service';
import { CategoryInfo, Recipe, RecipeSummary, summaryToRecipe } from '../../core/models';
import { RecipeBookStore } from '../../core/recipe-book.store';
import { ToastService } from '../../core/toast.service';
import { debouncedSignal } from '../../shared/debounce';
import { RecipeCard } from '../../shared/recipe-card';
import { StateMessage } from '../../shared/state-message';

type LoadState<T> = { status: 'loading' } | { status: 'ok'; data: T } | { status: 'error'; message: string };

@Component({
  selector: 'app-browse-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RecipeCard, StateMessage],
  template: `
    <section class="hero">
      <div>
        <h1>Encontre sua próxima receita</h1>
        <p>Explore receitas da TheMealDB por categoria e origem, guarde suas favoritas e crie as suas.</p>
      </div>
      <button type="button" class="btn btn--accent" (click)="surprise()" [disabled]="surprising()">
        🎲 {{ surprising() ? 'Sorteando…' : 'Me surpreenda' }}
      </button>
    </section>

    <section class="filters" aria-label="Filtros de busca">
      <div class="search">
        <label class="sr-only" for="q">Buscar receitas por nome</label>
        <span class="search__icon" aria-hidden="true">🔎</span>
        <input id="q" type="search" class="input" placeholder="Buscar por nome (ex.: chicken, pasta)…" autocomplete="off" [value]="search()" (input)="onSearch($any($event.target).value)" />
      </div>
      <div class="filters__select">
        <label for="area">Origem</label>
        <select id="area" class="input" [value]="area()" (change)="setArea($any($event.target).value)">
          <option value="">Todas as origens</option>
          @for (a of areas(); track a) {
            <option [value]="a">{{ a }}</option>
          }
        </select>
      </div>
    </section>

    @if (categories().status === 'ok') {
      <div class="chip-row" role="group" aria-label="Categorias">
        <button type="button" class="chip chip--btn" [class.active]="!category()" [attr.aria-pressed]="!category()" (click)="setCategory('')">Todas</button>
        @for (c of categoryList(); track c.name) {
          <button type="button" class="chip chip--btn" [class.active]="category() === c.name" [attr.aria-pressed]="category() === c.name" (click)="setCategory(c.name)">
            {{ c.name }}
          </button>
        }
      </div>
    }

    <div class="results-head">
      <h2>{{ heading() }}</h2>
      @if (results().status === 'ok') {
        <span class="muted">{{ visible().length }} {{ visible().length === 1 ? 'receita' : 'receitas' }}</span>
      }
    </div>

    @if (notice()) {
      <p class="notice" role="status">{{ notice() }}</p>
    }

    @switch (results().status) {
      @case ('loading') {
        <app-state-message kind="loading" message="Carregando receitas…" />
        <div class="grid" aria-hidden="true">
          @for (i of skeletons; track i) {
            <div class="skeleton"></div>
          }
        </div>
      }
      @case ('error') {
        <app-state-message kind="error" [message]="errorMessage()" [retryable]="true" (retry)="reload()" />
      }
      @default {
        @if (visible().length === 0) {
          <app-state-message message="Nenhuma receita encontrada. Tente outro termo ou filtro." />
        } @else {
          <div class="grid">
            @for (r of visible(); track r.id) {
              <app-recipe-card [recipe]="r" (toggleFavorite)="toggleFavorite($event)" />
            }
          </div>
        }
      }
    }
  `,
})
export class BrowsePage {
  /** Query params (withComponentInputBinding). */
  readonly c = input<string | undefined>();
  readonly a = input<string | undefined>();
  readonly q = input<string | undefined>();

  private readonly api = inject(MealDbService);
  private readonly router = inject(Router);
  private readonly store = inject(RecipeBookStore);
  private readonly toast = inject(ToastService);

  protected readonly skeletons = Array.from({ length: 8 }, (_, i) => i);
  protected readonly search = signal('');
  protected readonly category = signal('');
  protected readonly area = signal('');
  protected readonly surprising = signal(false);
  private readonly retryTick = signal(0);

  private readonly debouncedSearch = debouncedSignal(this.search, 400);

  protected readonly categories = toSignal(this.api.categories().pipe(
    map((data): LoadState<CategoryInfo[]> => ({ status: 'ok', data })),
    catchError((e) => of<LoadState<CategoryInfo[]>>({ status: 'error', message: describeHttpError(e) })),
    startWith<LoadState<CategoryInfo[]>>({ status: 'loading' }),
  ), { initialValue: { status: 'loading' } as LoadState<CategoryInfo[]> });

  protected readonly areas = toSignal(this.api.areas().pipe(catchError(() => of<string[]>([]))), { initialValue: [] as string[] });

  private readonly criteria = computed(() => ({
    q: this.debouncedSearch().trim(),
    c: this.category(),
    a: this.area(),
    tick: this.retryTick(),
  }));

  protected readonly results = toSignal<LoadState<RecipeSummary[]>, LoadState<RecipeSummary[]>>(
    toObservable(this.criteria).pipe(
      switchMap(({ q, c, a }) => {
        const request = q ? this.api.search(q) : a ? this.api.byArea(a) : this.api.byCategory(c || 'Chicken');
        return request.pipe(
          map((data): LoadState<RecipeSummary[]> => ({ status: 'ok', data })),
          catchError((e) => of<LoadState<RecipeSummary[]>>({ status: 'error', message: describeHttpError(e) })),
          startWith<LoadState<RecipeSummary[]>>({ status: 'loading' }),
        );
      }),
    ),
    { initialValue: { status: 'loading' } },
  );

  protected readonly categoryList = computed(() => {
    const c = this.categories();
    return c.status === 'ok' ? c.data : [];
  });

  protected readonly errorMessage = computed(() => {
    const r = this.results();
    return r.status === 'error' ? r.message : '';
  });

  protected readonly visible = computed<Recipe[]>(() => {
    const r = this.results();
    if (r.status !== 'ok') return [];
    const { q, c, a } = this.criteria();
    // A busca por nome também filtra no cliente por categoria/origem quando há metadados.
    return r.data
      .filter((s) => !q || !c || !s.category || s.category === c)
      .filter((s) => !q || !a || !s.area || s.area === a)
      .map(summaryToRecipe);
  });

  protected readonly heading = computed(() => {
    const { q, c, a } = this.criteria();
    if (q) return `Resultados para “${q}”`;
    if (a && c) return `${c} · ${a}`;
    if (a) return `Culinária ${a}`;
    return c ? c : 'Destaques: Chicken';
  });

  protected readonly notice = computed(() => {
    const { q, c, a } = this.criteria();
    if (!q && c && a) return 'A TheMealDB filtra por categoria ou por origem. Mostrando os resultados da origem selecionada.';
    return '';
  });

  constructor() {
    effect(() => {
      const c = this.c() ?? '';
      const a = this.a() ?? '';
      const q = this.q() ?? '';
      untracked(() => {
        this.category.set(c);
        this.area.set(a);
        this.search.set(q);
      });
    });
  }

  protected onSearch(value: string) {
    this.search.set(value);
    this.syncUrl();
  }
  protected setCategory(value: string) {
    this.category.set(value);
    this.syncUrl();
  }
  protected setArea(value: string) {
    this.area.set(value);
    this.syncUrl();
  }

  private syncUrl() {
    void this.router.navigate([], {
      queryParams: { c: this.category() || null, a: this.area() || null, q: this.search().trim() || null },
      replaceUrl: true,
    });
  }

  protected reload() {
    this.api.clearCache();
    this.retryTick.update((n) => n + 1);
  }

  protected surprise() {
    this.surprising.set(true);
    this.api.random().subscribe({
      next: (recipe) => {
        this.surprising.set(false);
        if (recipe) void this.router.navigate(['/receita', recipe.id]);
      },
      error: (e) => {
        this.surprising.set(false);
        this.toast.error(describeHttpError(e));
      },
    });
  }

  protected toggleFavorite(recipe: Recipe) {
    if (recipe.source === 'api') {
      // Resumos não trazem ingredientes: busca os detalhes para guardar o favorito completo.
      this.api.lookup(recipe.id).subscribe({
        next: (full) => this.applyFavorite(full ?? recipe),
        error: () => this.applyFavorite(recipe),
      });
      return;
    }
    this.applyFavorite(recipe);
  }

  private applyFavorite(recipe: Recipe) {
    const added = this.store.toggleFavorite(recipe);
    this.toast.success(added ? `“${recipe.name}” adicionada aos favoritos` : `“${recipe.name}” removida dos favoritos`);
  }
}
