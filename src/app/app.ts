import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { RecipeBookStore } from './core/recipe-book.store';
import { ToastService } from './core/toast.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a href="#conteudo" class="skip-link">Pular para o conteúdo</a>
    <header class="topbar">
      <div class="topbar__inner">
        <a routerLink="/" class="brand" aria-label="Livro de Receitas, início">
          <span class="brand__logo" aria-hidden="true">🍲</span>
          <span>Livro de Receitas</span>
        </a>
        <button type="button" class="icon-btn menu-btn" aria-label="Abrir menu" [attr.aria-expanded]="menuOpen()" (click)="menuOpen.set(!menuOpen())">☰</button>
        <nav aria-label="Menu principal" [class.open]="menuOpen()">
          <ul>
            @for (link of links; track link.path) {
              <li>
                <a [routerLink]="link.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: link.path === '/' }" (click)="menuOpen.set(false)">
                  <span aria-hidden="true">{{ link.icon }}</span> {{ link.label }}
                  @if (link.badge === 'favorites' && store.favorites().length) {
                    <span class="count">{{ store.favorites().length }}</span>
                  }
                  @if (link.badge === 'shopping' && store.pendingShoppingCount()) {
                    <span class="count count--accent">{{ store.pendingShoppingCount() }}</span>
                  }
                </a>
              </li>
            }
          </ul>
        </nav>
      </div>
    </header>
    <main id="conteudo" class="content" tabindex="-1">
      <router-outlet />
    </main>
    <footer class="footer">
      <p>
        Receitas da API <a href="https://www.themealdb.com/" target="_blank" rel="noopener noreferrer">TheMealDB</a> (em inglês).
        Suas receitas, favoritos e lista de compras ficam salvos apenas neste navegador.
      </p>
    </footer>
    <div class="toast-region" role="region" aria-label="Notificações" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class]="'toast--' + toast.kind" [attr.role]="toast.kind === 'error' ? 'alert' : 'status'">
          <span>{{ toast.message }}</span>
          <button type="button" class="toast__close" aria-label="Fechar notificação" (click)="toasts.dismiss(toast.id)">×</button>
        </div>
      }
    </div>
  `,
})
export class App {
  protected readonly store = inject(RecipeBookStore);
  protected readonly toasts = inject(ToastService);
  protected readonly menuOpen = signal(false);
  protected readonly links = [
    { path: '/', label: 'Explorar', icon: '🔎', badge: '' },
    { path: '/favoritos', label: 'Favoritos', icon: '♥', badge: 'favorites' },
    { path: '/minhas-receitas', label: 'Minhas receitas', icon: '✍️', badge: '' },
    { path: '/lista-de-compras', label: 'Lista de compras', icon: '🛒', badge: 'shopping' },
  ];
}
