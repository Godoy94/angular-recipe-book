import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RecipeBookStore } from '../../core/recipe-book.store';
import { ToastService } from '../../core/toast.service';
import { PageHeader } from '../../shared/page-header';
import { StateMessage } from '../../shared/state-message';

@Component({
  selector: 'app-shopping-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, PageHeader, StateMessage],
  template: `
    <app-page-header title="Lista de compras" subtitle="Gerada a partir das receitas selecionadas. Medidas compatíveis do mesmo ingrediente são somadas.">
      @if (store.shoppingList().length) {
        <button type="button" class="btn btn--ghost" (click)="copy()">📋 Copiar</button>
        <button type="button" class="btn btn--ghost" [disabled]="!hasChecked()" (click)="store.clearCheckedItems()">Remover marcados</button>
        <button type="button" class="btn btn--ghost btn--danger-text" (click)="clearAll()">Limpar tudo</button>
      }
    </app-page-header>

    <form class="card inline-form" [formGroup]="form" (ngSubmit)="addCustom()" novalidate>
      <div class="field grow">
        <label for="item-name">Adicionar item</label>
        <input id="item-name" class="input" formControlName="name" placeholder="Ex.: Papel-toalha" />
      </div>
      <div class="field">
        <label for="item-qty">Quantidade</label>
        <input id="item-qty" class="input" formControlName="quantity" placeholder="Ex.: 2 un" />
      </div>
      <button type="submit" class="btn btn--primary">Adicionar</button>
    </form>

    @if (store.shoppingList().length === 0) {
      <app-state-message message="Sua lista de compras está vazia. Abra uma receita ou selecione favoritos para gerar a lista.">
        <a routerLink="/" class="btn btn--primary">Explorar receitas</a>
      </app-state-message>
    } @else {
      <section class="card">
        <p class="muted progress" aria-live="polite">{{ done() }} de {{ store.shoppingList().length }} itens comprados</p>
        <ul class="shopping">
          @for (item of store.shoppingList(); track item.id) {
            <li [class.checked]="item.checked">
              <label class="shopping__check">
                <input type="checkbox" [checked]="item.checked" (change)="store.toggleShoppingItem(item.id)" />
                <span class="shopping__name">{{ item.name }}</span>
              </label>
              <span class="shopping__qty">{{ item.quantity }}</span>
              <span class="shopping__from muted">{{ item.recipes.join(', ') }}</span>
              <button type="button" class="icon-btn" [attr.aria-label]="'Remover ' + item.name" (click)="store.removeShoppingItem(item.id)">✕</button>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class ShoppingPage {
  protected readonly store = inject(RecipeBookStore);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly form = this.fb.group({ name: ['', Validators.required], quantity: [''] });
  protected readonly done = computed(() => this.store.shoppingList().filter((i) => i.checked).length);
  protected readonly hasChecked = computed(() => this.done() > 0);

  protected addCustom() {
    const { name, quantity } = this.form.getRawValue();
    if (!name.trim()) return;
    this.store.addCustomItem(name, quantity);
    this.form.reset();
  }

  protected clearAll() {
    this.store.clearShoppingList();
    this.toast.info('Lista de compras limpa');
  }

  protected async copy() {
    const text = this.store
      .shoppingList()
      .map((i) => `${i.checked ? '[x]' : '[ ]'} ${i.name}${i.quantity ? ' — ' + i.quantity : ''}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      this.toast.success('Lista copiada para a área de transferência');
    } catch {
      this.toast.error('Não foi possível copiar a lista');
    }
  }
}
