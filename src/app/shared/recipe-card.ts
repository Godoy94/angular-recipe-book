import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Recipe } from '../core/models';
import { RecipeBookStore } from '../core/recipe-book.store';

@Component({
  selector: 'app-recipe-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <article class="recipe-card">
      <a class="recipe-card__media" [routerLink]="['/receita', recipe().id]" [attr.aria-label]="'Ver receita ' + recipe().name">
        @if (recipe().imageUrl && !broken) {
          <img [src]="recipe().imageUrl" [alt]="recipe().name" loading="lazy" (error)="broken = true" />
        } @else {
          <div class="recipe-card__placeholder" aria-hidden="true">🍽️</div>
        }
        @if (recipe().source === 'user') {
          <span class="chip chip--mine">Minha receita</span>
        }
      </a>
      <div class="recipe-card__body">
        <h3><a [routerLink]="['/receita', recipe().id]">{{ recipe().name }}</a></h3>
        @if (recipe().category || recipe().area) {
          <p class="recipe-card__meta">
            @if (recipe().category) { <span>{{ recipe().category }}</span> }
            @if (recipe().area) { <span>{{ recipe().area }}</span> }
          </p>
        }
        @if (selectable()) {
          <label class="recipe-card__select">
            <input type="checkbox" [checked]="selected()" (change)="toggleSelect.emit()" />
            Selecionar para compras
          </label>
        }
      </div>
      <button
        type="button"
        class="fav-btn"
        [class.active]="favorite()"
        [attr.aria-pressed]="favorite()"
        [attr.aria-label]="(favorite() ? 'Remover dos favoritos: ' : 'Adicionar aos favoritos: ') + recipe().name"
        (click)="toggleFavorite.emit(recipe())"
      >
        {{ favorite() ? '♥' : '♡' }}
      </button>
    </article>
  `,
})
export class RecipeCard {
  readonly recipe = input.required<Recipe>();
  readonly selectable = input(false);
  readonly selected = input(false);
  readonly toggleSelect = output<void>();
  readonly toggleFavorite = output<Recipe>();
  protected broken = false;
  private readonly store = inject(RecipeBookStore);
  protected readonly favorite = computed(() => this.store.isFavorite(this.recipe().id));
}
