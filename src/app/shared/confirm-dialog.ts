import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';

/** Diálogo de confirmação baseado no <dialog> nativo (foco preso, Esc cancela). */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="modal" role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-msg" (cancel)="onCancel($event)">
      <div class="modal__body">
        <h2 id="confirm-title">{{ title() }}</h2>
        <p id="confirm-msg">{{ message() }}</p>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" (click)="cancelled.emit()">Cancelar</button>
          <button type="button" class="btn btn--danger" (click)="confirmed.emit()">{{ confirmLabel() }}</button>
        </div>
      </div>
    </dialog>
  `,
})
export class ConfirmDialog {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirmar');
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    afterNextRender(() => {
      const el = this.dialog().nativeElement;
      if (typeof el.showModal === 'function') el.showModal();
      else el.setAttribute('open', '');
      el.addEventListener('click', (event) => {
        if (event.target === el) this.cancelled.emit();
      });
    });
  }

  protected onCancel(event: Event) {
    event.preventDefault();
    this.cancelled.emit();
  }
}
