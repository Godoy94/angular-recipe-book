import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RecipeBookStore } from '../../core/recipe-book.store';
import { UserRecipeInput } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { PageHeader } from '../../shared/page-header';

const CATEGORY_SUGGESTIONS = ['Beef', 'Chicken', 'Dessert', 'Pasta', 'Pork', 'Seafood', 'Vegetarian', 'Vegan', 'Breakfast', 'Sobremesa', 'Lanche', 'Bebida'];
const AREA_SUGGESTIONS = ['Brazilian', 'Italian', 'Japanese', 'Mexican', 'French', 'American', 'Portuguese', 'Indian', 'Chinese', 'Thai'];


@Component({
  selector: 'app-recipe-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, PageHeader],
  template: `
    <app-page-header [title]="isEdit() ? 'Editar receita' : 'Nova receita'" subtitle="Adicione ingredientes e passos dinamicamente." />

    @if (isEdit() && !existing()) {
      <div class="state">
        <p>Receita não encontrada.</p>
        <a routerLink="/minhas-receitas" class="btn btn--primary">Voltar para minhas receitas</a>
      </div>
    } @else {
      <form class="card form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-grid">
          <div class="field field--wide">
            <label for="name">Nome da receita</label>
            <input id="name" class="input" formControlName="name" [attr.aria-invalid]="invalid('name')" aria-describedby="name-err" />
            <p id="name-err" class="field__error" role="alert">
              @if (touched('name')) {
                @if (form.controls.name.hasError('required')) { Informe o nome da receita. }
                @else if (form.controls.name.hasError('minlength')) { Use ao menos 3 caracteres. }
              }
            </p>
          </div>

          <div class="field">
            <label for="category">Categoria</label>
            <input id="category" class="input" formControlName="category" list="cat-options" placeholder="Ex.: Sobremesa" />
            <datalist id="cat-options">
              @for (c of categories; track c) { <option [value]="c"></option> }
            </datalist>
          </div>

          <div class="field">
            <label for="area">Origem / culinária</label>
            <input id="area" class="input" formControlName="area" list="area-options" placeholder="Ex.: Brazilian" />
            <datalist id="area-options">
              @for (a of areas; track a) { <option [value]="a"></option> }
            </datalist>
          </div>

          <div class="field">
            <label for="servings">Porções</label>
            <input id="servings" type="number" min="1" max="100" class="input" formControlName="servings" [attr.aria-invalid]="invalid('servings')" aria-describedby="srv-err" />
            <p id="srv-err" class="field__error" role="alert">
              @if (touched('servings') && form.controls.servings.invalid) { Informe um número de porções entre 1 e 100. }
            </p>
          </div>

          <div class="field">
            <label for="tags">Tags (separadas por vírgula)</label>
            <input id="tags" class="input" formControlName="tags" placeholder="Ex.: Rápido, Sem glúten" />
          </div>

          <div class="field field--wide">
            <label for="imageUrl">URL da imagem</label>
            <input id="imageUrl" type="url" class="input" formControlName="imageUrl" placeholder="https://…" [attr.aria-invalid]="invalid('imageUrl')" aria-describedby="img-err" />
            <p id="img-err" class="field__error" role="alert">
              @if (touched('imageUrl') && form.controls.imageUrl.invalid) { Informe uma URL válida começando com http:// ou https://. }
            </p>
            @if (imagePreview(); as src) {
              <img class="image-preview" [src]="src" alt="Prévia da imagem da receita" (error)="imageBroken.set(true)" />
            }
          </div>

          <div class="field field--wide">
            <label for="youtubeUrl">Link do YouTube (opcional)</label>
            <input id="youtubeUrl" type="url" class="input" formControlName="youtubeUrl" placeholder="https://www.youtube.com/watch?v=…" [attr.aria-invalid]="invalid('youtubeUrl')" aria-describedby="yt-err" />
            <p id="yt-err" class="field__error" role="alert">
              @if (touched('youtubeUrl') && form.controls.youtubeUrl.invalid) { Informe uma URL válida. }
            </p>
          </div>
        </div>

        <fieldset class="repeat" formArrayName="ingredients">
          <legend>Ingredientes</legend>
          @for (group of ingredients.controls; track group; let i = $index) {
            <div class="repeat__row" [formGroupName]="i">
              <label class="sr-only" [for]="'ing-name-' + i">Ingrediente {{ i + 1 }}</label>
              <input [id]="'ing-name-' + i" class="input grow" formControlName="name" placeholder="Ingrediente (ex.: Farinha de trigo)" [attr.aria-invalid]="group.controls.name.touched && group.controls.name.invalid" />
              <label class="sr-only" [for]="'ing-measure-' + i">Quantidade do ingrediente {{ i + 1 }}</label>
              <input [id]="'ing-measure-' + i" class="input repeat__measure" formControlName="measure" placeholder="Quantidade (ex.: 2 cups)" />
              <div class="repeat__tools">
                <button type="button" class="icon-btn" [disabled]="i === 0" (click)="move(ingredients, i, -1)" [attr.aria-label]="'Mover ingrediente ' + (i + 1) + ' para cima'">↑</button>
                <button type="button" class="icon-btn" [disabled]="i === ingredients.length - 1" (click)="move(ingredients, i, 1)" [attr.aria-label]="'Mover ingrediente ' + (i + 1) + ' para baixo'">↓</button>
                <button type="button" class="icon-btn icon-btn--danger" (click)="ingredients.removeAt(i)" [attr.aria-label]="'Remover ingrediente ' + (i + 1)">✕</button>
              </div>
            </div>
          }
          @if (submitted() && !hasIngredient()) {
            <p class="field__error" role="alert">Adicione ao menos um ingrediente.</p>
          }
          <button type="button" class="btn btn--ghost btn--sm" (click)="addIngredient()">+ Adicionar ingrediente</button>
        </fieldset>

        <fieldset class="repeat" formArrayName="instructions">
          <legend>Modo de preparo</legend>
          @for (ctrl of instructions.controls; track ctrl; let i = $index) {
            <div class="repeat__row">
              <span class="repeat__index" aria-hidden="true">{{ i + 1 }}</span>
              <label class="sr-only" [for]="'step-' + i">Passo {{ i + 1 }}</label>
              <textarea [id]="'step-' + i" class="input grow" rows="2" [formControlName]="i" placeholder="Descreva o passo"></textarea>
              <div class="repeat__tools">
                <button type="button" class="icon-btn" [disabled]="i === 0" (click)="move(instructions, i, -1)" [attr.aria-label]="'Mover passo ' + (i + 1) + ' para cima'">↑</button>
                <button type="button" class="icon-btn" [disabled]="i === instructions.length - 1" (click)="move(instructions, i, 1)" [attr.aria-label]="'Mover passo ' + (i + 1) + ' para baixo'">↓</button>
                <button type="button" class="icon-btn icon-btn--danger" (click)="instructions.removeAt(i)" [attr.aria-label]="'Remover passo ' + (i + 1)">✕</button>
              </div>
            </div>
          }
          <button type="button" class="btn btn--ghost btn--sm" (click)="addStep()">+ Adicionar passo</button>
        </fieldset>

        <div class="form-actions">
          <a routerLink="/minhas-receitas" class="btn btn--ghost">Cancelar</a>
          <button type="submit" class="btn btn--primary">{{ isEdit() ? 'Salvar alterações' : 'Criar receita' }}</button>
        </div>
      </form>
    }
  `,
})
export class RecipeFormPage {
  /** Parâmetro de rota :id (edição). */
  readonly id = input<string | undefined>();

  private readonly store = inject(RecipeBookStore);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly categories = CATEGORY_SUGGESTIONS;
  protected readonly areas = AREA_SUGGESTIONS;
  protected readonly submitted = signal(false);
  protected readonly imageBroken = signal(false);
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly existing = computed(() => (this.id() ? this.store.findUserRecipe(this.id()!) : undefined));

  protected readonly form = this.fb.group({
    name: this.fb.control('', [Validators.required, Validators.minLength(3)]),
    category: this.fb.control(''),
    area: this.fb.control(''),
    servings: this.fb.control(4, [Validators.required, Validators.min(1), Validators.max(100)]),
    tags: this.fb.control(''),
    imageUrl: this.fb.control('', Validators.pattern(/^https?:\/\/\S+$/i)),
    youtubeUrl: this.fb.control('', Validators.pattern(/^https?:\/\/\S+$/i)),
    ingredients: this.fb.array([this.ingredientGroup(), this.ingredientGroup()]),
    instructions: this.fb.array([this.stepControl()]),
  });

  protected get ingredients() {
    return this.form.controls.ingredients;
  }
  protected get instructions() {
    return this.form.controls.instructions;
  }

  private readonly imageValue = signal('');
  protected readonly imagePreview = computed(() => {
    const url = this.imageValue().trim();
    return /^https?:\/\/\S+$/i.test(url) && !this.imageBroken() ? url : null;
  });

  constructor() {
    this.form.controls.imageUrl.valueChanges.subscribe((v) => {
      this.imageBroken.set(false);
      this.imageValue.set(v);
    });
    effect(() => {
      const recipe = this.existing();
      if (!recipe) return;
      untracked(() => {
        this.form.patchValue({
          name: recipe.name,
          category: recipe.category,
          area: recipe.area,
          servings: recipe.servings,
          tags: recipe.tags.join(', '),
          imageUrl: recipe.imageUrl,
          youtubeUrl: recipe.youtubeUrl,
        });
        this.ingredients.clear();
        for (const ing of recipe.ingredients) this.ingredients.push(this.ingredientGroup(ing.name, ing.measure));
        if (this.ingredients.length === 0) this.ingredients.push(this.ingredientGroup());
        this.instructions.clear();
        for (const step of recipe.instructions) this.instructions.push(this.stepControl(step));
        if (this.instructions.length === 0) this.instructions.push(this.stepControl());
        this.imageValue.set(recipe.imageUrl);
      });
    });
  }

  private ingredientGroup(name = '', measure = '') {
    return this.fb.group({
      name: this.fb.control(name),
      measure: this.fb.control(measure),
    });
  }

  private stepControl(text = '') {
    return this.fb.control(text);
  }

  protected addIngredient() {
    this.ingredients.push(this.ingredientGroup());
  }
  protected addStep() {
    this.instructions.push(this.stepControl());
  }

  protected move(array: FormArray, index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= array.length) return;
    const control = array.at(index);
    array.removeAt(index, { emitEvent: false });
    array.insert(target, control);
  }

  protected hasIngredient() {
    return this.ingredients.controls.some((g) => g.controls.name.value.trim().length > 0);
  }

  protected touched(name: 'name' | 'servings' | 'imageUrl' | 'youtubeUrl') {
    const c = this.form.controls[name];
    return c.touched || c.dirty || this.submitted();
  }
  protected invalid(name: 'name' | 'servings' | 'imageUrl' | 'youtubeUrl') {
    return this.touched(name) && this.form.controls[name].invalid;
  }

  protected submit() {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || !this.hasIngredient()) return;
    const v = this.form.getRawValue();
    const input: UserRecipeInput = {
      name: v.name,
      category: v.category.trim(),
      area: v.area.trim(),
      imageUrl: v.imageUrl.trim(),
      servings: Number(v.servings) || 1,
      tags: v.tags.split(',').map((t) => t.trim()).filter(Boolean),
      ingredients: v.ingredients.map((i) => ({ name: i.name, measure: i.measure })),
      instructions: v.instructions,
      youtubeUrl: v.youtubeUrl.trim(),
    };
    const saved = this.store.saveUserRecipe(this.isEdit() ? this.id()! : null, input);
    this.toast.success(this.isEdit() ? `“${saved.name}” atualizada` : `“${saved.name}” criada`);
    void this.router.navigate(['/receita', saved.id]);
  }
}
