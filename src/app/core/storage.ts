import { Injectable } from '@angular/core';

export const STORAGE_PREFIX = 'recipe-book:';

/** Abstração pequena do localStorage, tolerante a indisponibilidade e JSON inválido. */
@Injectable({ providedIn: 'root' })
export class StorageService {
  read<T>(key: string, fallback: T): T {
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  write(key: string, value: unknown): void {
    try {
      globalThis.localStorage?.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    } catch {
      // quota excedida ou storage bloqueado: o estado continua apenas em memória
    }
  }
}
