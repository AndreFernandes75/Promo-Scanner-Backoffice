import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AppStateService {
  private contextSignal = signal<string>('dashboard');

  get context() {
    return this.contextSignal.asReadonly();
  }

  setContext(context: string): void {
    this.contextSignal.set(context);
  }

  getItemValueFromLocalStorage(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  writeToLocalStorage(item: { key: string; value: string }): void {
    try {
      window.localStorage.setItem(item.key, item.value);
    } catch {
      // Ignore storage errors in private browsing modes
    }
  }
}
