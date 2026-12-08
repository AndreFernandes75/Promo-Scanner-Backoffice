import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { LojaInsignia } from 'core/models';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';

const STORAGE_KEY = 'promoscanner_mock_lojas_insignias';

const SEED_LOJAS: LojaInsignia[] = [
  { id: 42, insignia: 'Continente', loja: 'Ovar' },
  { id: 66, insignia: 'Continente', loja: 'Loures' },
  { id: 91, insignia: 'Continente Madeira', loja: 'Funchal' },
  { id: 88, insignia: 'Mercadona', loja: 'Alverca' },
  { id: 19, insignia: 'Auchan', loja: 'Gondomar' },
  { id: 53, insignia: 'Intermarché', loja: 'Ovar' },
  { id: 74, insignia: 'Lidl', loja: 'Sintra' },
];

@Injectable({ providedIn: 'root' })
export class LojaInsigniaService {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);

  private itemsSignal = signal<LojaInsignia[]>(this.loadFromStorage());
  public readonly items = this.itemsSignal.asReadonly();

  private get useMock(): boolean {
    return this.appConfig.appConfiguration?.useMockData ?? true;
  }

  private get endpoint(): string {
    return `${this.appConfig.appConfiguration?.apiUrl ?? ''}/backoffice/lojas-insignias`;
  }

  private loadFromStorage(): LojaInsignia[] {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as LojaInsignia[];
      }
    } catch {
      // Fallback to seed
    }
    return [...SEED_LOJAS];
  }

  private persist(items: LojaInsignia[]): void {
    this.itemsSignal.set(items);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }

  public getAll(): Observable<LojaInsignia[]> {
    if (this.useMock) {
      return of(this.itemsSignal());
    }
    return this.http
      .get<LojaInsignia[]>(this.endpoint)
      .pipe(tap((list) => this.itemsSignal.set(list)));
  }

  public create(payload: Omit<LojaInsignia, 'id'>): Observable<LojaInsignia> {
    if (this.useMock) {
      const nextId =
        Math.max(0, ...this.itemsSignal().map((i) => i.id)) + 1;
      const created: LojaInsignia = { ...payload, id: nextId };
      this.persist([created, ...this.itemsSignal()]);
      return of(created);
    }
    return this.http.post<LojaInsignia>(this.endpoint, payload).pipe(
      tap((created) => this.itemsSignal.set([created, ...this.itemsSignal()])),
    );
  }

  public update(id: number, payload: Partial<LojaInsignia>): Observable<LojaInsignia> {
    if (this.useMock) {
      let updatedItem!: LojaInsignia;
      const next = this.itemsSignal().map((item) => {
        if (item.id === id) {
          updatedItem = { ...item, ...payload, id };
          return updatedItem;
        }
        return item;
      });
      this.persist(next);
      return of(updatedItem);
    }
    return this.http.put<LojaInsignia>(`${this.endpoint}/${id}`, payload).pipe(
      tap((updated) =>
        this.itemsSignal.set(
          this.itemsSignal().map((i) => (i.id === id ? updated : i)),
        ),
      ),
    );
  }

  public delete(id: number): Observable<void> {
    if (this.useMock) {
      this.persist(this.itemsSignal().filter((i) => i.id !== id));
      return of(void 0);
    }
    return this.http.delete<void>(`${this.endpoint}/${id}`).pipe(
      tap(() =>
        this.itemsSignal.set(this.itemsSignal().filter((i) => i.id !== id)),
      ),
    );
  }

  public resetMockData(): void {
    this.persist([...SEED_LOJAS]);
  }
}
