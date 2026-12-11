import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Recipe } from '../../core/models';
import { RecipeBookStore } from '../../core/recipe-book.store';
import { ToastService } from '../../core/toast.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { PageHeader } from '../../shared/page-header';
import { RecipeCard } from '../../shared/recipe-card';
import { StateMessage } from '../../shared/state-message';

@Component({
  selector: 'app-my-recipes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ConfirmDialog, PageHeader, RecipeCard, StateMessage],
  template: `
    <app-page-header title="Minhas receitas" subtitle="Crie, edite e organize suas próprias receitas. Elas ficam salvas neste navegador.">
      <a routerLink="/minhas-receitas/nova" class="btn btn--primary">+ Nova receita</a>
    </app-page-header>

    @if (store.userRecipes().length === 0) {
      <app-state-message message="Você ainda não criou nenhuma receita.">
        <a routerLink="/minhas-receitas/nova" class="btn btn--primary">Criar minha primeira receita</a>
      </app-state-message>
    } @else {
      <div class="grid">
        @for (r of store.userRecipes(); track r.id) {
          <div class="mine">
            <app-recipe-card [recipe]="r" (toggleFavorite)="toggleFavorite($event)" />
            <div class="mine__actions">
              <a class="btn btn--ghost btn--sm" [routerLink]="['/minhas-receitas', r.id, 'editar']" [attr.aria-label]="'Editar ' + r.name">Editar</a>
              <button type="button" class="btn btn--ghost btn--sm btn--danger-text" [attr.aria-label]="'Excluir ' + r.name" (click)="pendingDelete.set(r)">Excluir</button>
            </div>
          </div>
        }
      </div>
    }

    @if (pendingDelete(); as target) {
      <app-confirm-dialog
        title="Excluir receita"
        [message]="'Tem certeza que deseja excluir “' + target.name + '”?'"
        confirmLabel="Excluir"
        (confirmed)="confirmDelete(target)"
        (cancelled)="pendingDelete.set(null)"
      />
    }
  `,
})
export class MyRecipesPage {
  protected readonly store = inject(RecipeBookStore);
  private readonly toast = inject(ToastService);
  protected readonly pendingDelete = signal<Recipe | null>(null);

  protected toggleFavorite(recipe: Recipe) {
    const added = this.store.toggleFavorite(recipe);
    this.toast.success(added ? 'Adicionada aos favoritos' : 'Removida dos favoritos');
  }

  protected confirmDelete(recipe: Recipe) {
    this.store.deleteUserRecipe(recipe.id);
    this.pendingDelete.set(null);
    this.toast.success(`“${recipe.name}” excluída`);
  }
}
