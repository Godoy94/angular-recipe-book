import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { describeHttpError } from '../../core/mealdb.service';
import { Recipe } from '../../core/models';
import { scaleMeasure } from '../../core/quantity';
import { RecipeBookStore } from '../../core/recipe-book.store';
import { RecipeRepository } from '../../core/recipe.repository';
import { ToastService } from '../../core/toast.service';
import { ServingsScaler } from '../../shared/servings-scaler';
import { StateMessage } from '../../shared/state-message';

type Status = 'loading' | 'ok' | 'not-found' | 'error';

@Component({
  selector: 'app-recipe-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ServingsScaler, StateMessage],
  template: `
    @switch (status()) {
      @case ('loading') {
        <app-state-message kind="loading" message="Carregando receita…" />
      }
      @case ('error') {
        <app-state-message kind="error" [message]="error()" [retryable]="true" (retry)="reload()" />
      }
      @case ('not-found') {
        <app-state-message message="Receita não encontrada.">
          <a routerLink="/" class="btn btn--primary">Voltar ao início</a>
        </app-state-message>
      }
      @default {
        @if (recipe(); as r) {
          <nav class="breadcrumb" aria-label="Você está em">
            <a routerLink="/">Explorar</a> <span aria-hidden="true">/</span> <span aria-current="page">{{ r.name }}</span>
          </nav>

          <article class="detail">
            <header class="detail__hero">
              <div class="detail__image">
                @if (r.imageUrl) {
                  <img [src]="r.imageUrl" [alt]="r.name" />
                } @else {
                  <div class="recipe-card__placeholder" aria-hidden="true">🍽️</div>
                }
              </div>
              <div class="detail__info">
                @if (r.source === 'user') { <span class="chip chip--mine">Minha receita</span> }
                <h1>{{ r.name }}</h1>
                <ul class="tags" aria-label="Informações">
                  @if (r.category) { <li class="chip">{{ r.category }}</li> }
                  @if (r.area) { <li class="chip">{{ r.area }}</li> }
                  @for (t of r.tags; track t) { <li class="chip chip--tag">{{ t }}</li> }
                </ul>
                <div class="detail__actions">
                  <button type="button" class="btn" [class.btn--primary]="!favorite()" [class.btn--ghost]="favorite()" [attr.aria-pressed]="favorite()" (click)="toggleFavorite(r)">
                    {{ favorite() ? '♥ Nos favoritos' : '♡ Favoritar' }}
                  </button>
                  <button type="button" class="btn btn--accent" (click)="addToShoppingList(r)">🛒 Adicionar à lista de compras</button>
                  @if (r.youtubeUrl) {
                    <a class="btn btn--ghost" [href]="r.youtubeUrl" target="_blank" rel="noopener noreferrer">▶ Ver no YouTube</a>
                  }
                  @if (r.source === 'user') {
                    <a class="btn btn--ghost" [routerLink]="['/minhas-receitas', r.id, 'editar']">Editar</a>
                  }
                </div>
              </div>
            </header>

            <div class="detail__grid">
              <section class="card" aria-labelledby="ing-title">
                <div class="card__head">
                  <h2 id="ing-title">Ingredientes</h2>
                  <app-servings-scaler [base]="r.servings" [(servings)]="servings" />
                </div>
                @if (scaledIngredients().length) {
                  <ul class="ingredients">
                    @for (i of scaledIngredients(); track $index) {
                      <li>
                        <span class="ingredients__name">{{ i.name }}</span>
                        <span class="ingredients__measure">{{ i.measure || '—' }}</span>
                      </li>
                    }
                  </ul>
                } @else {
                  <p class="muted">Nenhum ingrediente informado.</p>
                }
              </section>

              <section class="card" aria-labelledby="steps-title">
                <h2 id="steps-title">Modo de preparo</h2>
                @if (r.instructions.length) {
                  <ol class="steps">
                    @for (s of r.instructions; track $index) {
                      <li>{{ s }}</li>
                    }
                  </ol>
                } @else {
                  <p class="muted">Modo de preparo não informado.</p>
                }
              </section>
            </div>
          </article>
        }
      }
    }
  `,
})
export class RecipeDetailPage {
  /** Parâmetro de rota :id. */
  readonly id = input.required<string>();

  private readonly repo = inject(RecipeRepository);
  private readonly store = inject(RecipeBookStore);
  private readonly toast = inject(ToastService);
  protected readonly router = inject(Router);

  protected readonly recipe = signal<Recipe | null>(null);
  protected readonly status = signal<Status>('loading');
  protected readonly error = signal('');
  protected readonly servings = signal(4);

  protected readonly favorite = computed(() => {
    const r = this.recipe();
    return !!r && this.store.isFavorite(r.id);
  });

  protected readonly scaledIngredients = computed(() => {
    const r = this.recipe();
    if (!r) return [];
    const factor = r.servings > 0 ? this.servings() / r.servings : 1;
    return r.ingredients.map((i) => ({ name: i.name, measure: scaleMeasure(i.measure, factor) }));
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.fetch(id));
    });
  }

  protected reload() {
    this.fetch(this.id());
  }

  private fetch(id: string) {
    this.status.set('loading');
    this.repo.getById(id).subscribe({
      next: (recipe) => {
        this.recipe.set(recipe);
        this.servings.set(recipe?.servings ?? 4);
        this.status.set(recipe ? 'ok' : 'not-found');
      },
      error: (e) => {
        this.error.set(describeHttpError(e));
        this.status.set('error');
      },
    });
  }

  protected toggleFavorite(recipe: Recipe) {
    const added = this.store.toggleFavorite(recipe);
    this.toast.success(added ? 'Adicionada aos favoritos' : 'Removida dos favoritos');
  }

  protected addToShoppingList(recipe: Recipe) {
    this.store.addRecipesToShoppingList([{ recipe, servings: this.servings() }]);
    this.toast.success(`Ingredientes de “${recipe.name}” adicionados à lista de compras`);
  }
}
