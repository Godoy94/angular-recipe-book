import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RecipeBookStore } from '../../core/recipe-book.store';
import { qa, q, type } from '../../testing/dom';
import { ShoppingPage } from './shopping-page';

describe('ShoppingPage', () => {
  let store: RecipeBookStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    store = TestBed.inject(RecipeBookStore);
  });

  it('shows an empty state', () => {
    const f = TestBed.createComponent(ShoppingPage);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('Sua lista de compras está vazia');
  });

  it('adds a custom item through the form', () => {
    const f = TestBed.createComponent(ShoppingPage);
    f.detectChanges();
    type(f, '#item-name', 'Papel-toalha');
    type(f, '#item-qty', '2 un');
    q<HTMLFormElement>(f, 'form')!.dispatchEvent(new Event('submit'));
    f.detectChanges();
    expect(qa(f, '.shopping li')).toHaveLength(1);
    expect(q(f, '.shopping__qty')?.textContent?.trim()).toBe('2 un');
  });

  it('checks items, shows progress and removes checked ones', () => {
    store.addCustomItem('Leite', '1 l');
    store.addCustomItem('Pão');
    const f = TestBed.createComponent(ShoppingPage);
    f.detectChanges();
    qa<HTMLInputElement>(f, '.shopping input[type=checkbox]')[0].click();
    f.detectChanges();
    expect(q(f, '.progress')?.textContent).toContain('1 de 2');
    expect(qa(f, '.shopping li.checked')).toHaveLength(1);
    qa<HTMLButtonElement>(f, '.page-header .btn').find((b) => b.textContent?.includes('Remover marcados'))!.click();
    f.detectChanges();
    expect(qa(f, '.shopping li')).toHaveLength(1);
    expect(q(f, '.shopping__name')?.textContent).toContain('Pão');
  });
});
