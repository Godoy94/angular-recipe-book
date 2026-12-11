import { Signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';

/** Signal com o valor de `source` após ficar estável por `ms` (para buscas). */
export function debouncedSignal<T>(source: Signal<T>, ms = 400): Signal<T> {
  return toSignal(toObservable(source).pipe(debounceTime(ms), distinctUntilChanged()), { initialValue: source() });
}
