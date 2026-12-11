import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-state-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="state" [class.state--error]="kind() === 'error'" [attr.role]="kind() === 'error' ? 'alert' : 'status'">
      @if (kind() === 'loading') {
        <span class="spinner" aria-hidden="true"></span>
      } @else {
        <span class="state__icon" aria-hidden="true">{{ icon() || (kind() === 'error' ? '⚠️' : '🍳') }}</span>
      }
      <p>{{ message() }}</p>
      <ng-content />
      @if (retryable()) {
        <button type="button" class="btn btn--primary" (click)="retry.emit()">Tentar novamente</button>
      }
    </div>
  `,
})
export class StateMessage {
  readonly kind = input<'loading' | 'empty' | 'error'>('empty');
  readonly message = input.required<string>();
  readonly icon = input('');
  readonly retryable = input(false);
  readonly retry = output<void>();
}
