import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';

/** Controle de porções: − / + com o fator de escala em relação às porções base. */
@Component({
  selector: 'app-servings-scaler',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="scaler" role="group" aria-label="Número de porções">
      <span class="scaler__label">Porções</span>
      <div class="scaler__controls">
        <button type="button" class="scaler__btn" (click)="change(-1)" [disabled]="servings() <= min" aria-label="Diminuir porções">−</button>
        <output class="scaler__value" aria-live="polite">{{ servings() }}</output>
        <button type="button" class="scaler__btn" (click)="change(1)" [disabled]="servings() >= max" aria-label="Aumentar porções">+</button>
      </div>
      @if (factor() !== 1) {
        <button type="button" class="btn btn--ghost btn--sm" (click)="servings.set(base())">Redefinir ({{ base() }})</button>
      }
      @if (factor() !== 1) {
        <span class="scaler__factor muted">quantidades ×{{ factorLabel() }}</span>
      }
    </div>
  `,
})
export class ServingsScaler {
  readonly base = input.required<number>();
  readonly servings = model.required<number>();
  protected readonly min = 1;
  protected readonly max = 50;

  protected readonly factor = computed(() => (this.base() > 0 ? this.servings() / this.base() : 1));
  protected readonly factorLabel = computed(() => {
    const f = this.factor();
    return (Math.round(f * 100) / 100).toString().replace('.', ',');
  });

  protected change(delta: number) {
    this.servings.update((v) => Math.min(this.max, Math.max(this.min, v + delta)));
  }
}
