import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RecipeBookStore } from '../../core/recipe-book.store';
import { qa, q, type } from '../../testing/dom';
import { RecipeFormPage } from './recipe-form-page';

describe('RecipeFormPage', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  function setup(id?: string) {
    const fixture = TestBed.createComponent(RecipeFormPage);
    if (id) fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
    return fixture;
  }
  const submit = (f: ReturnType<typeof TestBed.createComponent>) => {
    q<HTMLFormElement>(f, 'form')!.dispatchEvent(new Event('submit'));
    f.detectChanges();
  };

  it('starts with two ingredient rows and one step, and adds/removes rows dynamically', () => {
    const f = setup();
    expect(qa(f, '[id^=ing-name-]')).toHaveLength(2);
    expect(qa(f, '[id^=step-]')).toHaveLength(1);
    qa<HTMLButtonElement>(f, '.repeat .btn--ghost')[0].click();
    qa<HTMLButtonElement>(f, '.repeat .btn--ghost')[1].click();
    f.detectChanges();
    expect(qa(f, '[id^=ing-name-]')).toHaveLength(3);
    expect(qa(f, '[id^=step-]')).toHaveLength(2);
    q<HTMLButtonElement>(f, '[aria-label="Remover ingrediente 1"]')!.click();
    f.detectChanges();
    expect(qa(f, '[id^=ing-name-]')).toHaveLength(2);
  });

  it('reorders ingredients', () => {
    const f = setup();
    type(f, '#ing-name-0', 'Farinha');
    type(f, '#ing-name-1', 'Ovos');
    q<HTMLButtonElement>(f, '[aria-label="Mover ingrediente 2 para cima"]')!.click();
    f.detectChanges();
    expect(q<HTMLInputElement>(f, '#ing-name-0')!.value).toBe('Ovos');
    expect(q<HTMLInputElement>(f, '#ing-name-1')!.value).toBe('Farinha');
  });

  it('validates name, image URL and at least one ingredient', () => {
    const f = setup();
    const store = TestBed.inject(RecipeBookStore);
    type(f, '#imageUrl', 'ftp://x');
    submit(f);
    const text = (f.nativeElement as HTMLElement).textContent!;
    expect(text).toContain('Informe o nome da receita');
    expect(text).toContain('URL válida');
    expect(text).toContain('Adicione ao menos um ingrediente');
    expect(store.userRecipes()).toHaveLength(0);
  });

  it('creates a recipe with FormArray ingredients and steps', () => {
    const f = setup();
    const store = TestBed.inject(RecipeBookStore);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    type(f, '#name', 'Bolo de fubá');
    type(f, '#servings', '6');
    type(f, '#tags', 'Caseiro, Festa');
    type(f, '#ing-name-0', 'Fubá');
    type(f, '#ing-measure-0', '2 xícaras');
    type(f, '#ing-name-1', 'Ovos');
    type(f, '#ing-measure-1', '3');
    type(f, '#step-0', 'Misture tudo.');
    submit(f);
    const [recipe] = store.userRecipes();
    expect(recipe.name).toBe('Bolo de fubá');
    expect(recipe.servings).toBe(6);
    expect(recipe.tags).toEqual(['Caseiro', 'Festa']);
    expect(recipe.ingredients).toEqual([{ name: 'Fubá', measure: '2 xícaras' }, { name: 'Ovos', measure: '3' }]);
    expect(recipe.instructions).toEqual(['Misture tudo.']);
    expect(navigate).toHaveBeenCalledWith(['/receita', recipe.id]);
  });

  it('loads an existing recipe for editing and updates it', async () => {
    const store = TestBed.inject(RecipeBookStore);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const existing = store.saveUserRecipe(null, { name: 'Pudim', category: 'Sobremesa', area: '', imageUrl: '', servings: 8, tags: [], ingredients: [{ name: 'Leite', measure: '1 l' }], instructions: ['Bata', 'Asse'], youtubeUrl: '' });
    const f = setup(existing.id);
    await f.whenStable();
    f.detectChanges();
    expect(q<HTMLInputElement>(f, '#name')!.value).toBe('Pudim');
    expect(qa(f, '[id^=step-]')).toHaveLength(2);
    expect(q(f, 'app-page-header h1')?.textContent).toContain('Editar receita');
    type(f, '#name', 'Pudim de leite');
    submit(f);
    expect(store.userRecipes()).toHaveLength(1);
    expect(store.userRecipes()[0].name).toBe('Pudim de leite');
  });
});
