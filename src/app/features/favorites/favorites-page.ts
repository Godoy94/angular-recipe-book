import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Recipe } from '../../core/models';
import { RecipeBookStore } from '../../core/recipe-book.store';
import { ToastService } from '../../core/toast.service';
import { PageHeader } from '../../shared/page-header';
import { RecipeCard } from '../../shared/recipe-card';
import { StateMessage } from '../../shared/state-message';

@Component({
  selector: 'app-favorites-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeader, RecipeCard, StateMessage],
  template: `
    <app-page-header title="Favoritos" subtitle="Receitas que você salvou, da TheMealDB ou suas. Ficam guardadas neste navegador.">
      @if (store.favorites().length) {
        <button type="button" class="btn btn--ghost" (click)="selectionMode.set(!selectionMode()); selected.set([])">
          {{ selectionMode() ? 'Cancelar seleção' : '🛒 Selecionar para compras' }}
        </button>
      }
    </app-page-header>

    @if (store.favorites().length === 0) {
      <app-state-message message="Você ainda não tem favoritos. Toque no ♡ de uma receita para salvar.">
        <a routerLink="/" class="btn btn--primary">Explorar receitas</a>
      </app-state-message>
    } @else {
      @if (selectionMode()) {
        <div class="selection-bar" role="status">
          <span>{{ selected().length }} selecionada(s)</span>
          <button type="button" class="btn btn--accent" [disabled]="selected().length === 0" (click)="addSelected()">Gerar lista de compras</button>
        </div>
      }
      <div class="grid">
        @for (r of store.favorites(); track r.id) {
          <app-recipe-card
            [recipe]="r"
            [selectable]="selectionMode()"
            [selected]="selected().includes(r.id)"
            (toggleSelect)="toggle(r.id)"
            (toggleFavorite)="remove($event)"
          />
        }
      </div>
    }
  `,
})
export class FavoritesPage {
  protected readonly store = inject(RecipeBookStore);
  private readonly toast = inject(ToastService);
  protected readonly selectionMode = signal(false);
  protected readonly selected = signal<string[]>([]);

  protected readonly selectedRecipes = computed(() => this.store.favorites().filter((r) => this.selected().includes(r.id)));

  protected toggle(id: string) {
    this.selected.update((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  }

  protected remove(recipe: Recipe) {
    this.store.toggleFavorite(recipe);
    this.toast.info(`“${recipe.name}” removida dos favoritos`);
  }

  protected addSelected() {
    const recipes = this.selectedRecipes();
    this.store.addRecipesToShoppingList(recipes.map((recipe) => ({ recipe, servings: recipe.servings })));
    this.toast.success(`${recipes.length} receita(s) adicionada(s) à lista de compras`);
    this.selectionMode.set(false);
    this.selected.set([]);
  }
}
