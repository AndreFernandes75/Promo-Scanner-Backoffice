import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { ArtigoConcorrencia } from 'core/models';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';

const STORAGE_KEY = 'promoscanner_mock_artigos_concorrencia';

const SEED_CONCORRENCIA: ArtigoConcorrencia[] = [
  {
    id: 201,
    insignia: 'Continente',
    codigoArtigo: '906315',
    descricaoArtigoConcorrente: 'FEIJÃO ENCARNADO SECO CNT KG',
    quantidadeLiquida: '1',
    quantidadeLiquidaPd: '0.5',
    fatorConversao: 0.5,
    pesoVariavelPermitido: false,
  },
  {
    id: 202,
    insignia: 'Continente Madeira',
    codigoArtigo: '906315',
    descricaoArtigoConcorrente: 'FEIJÃO ENCARNADO CNT SECO 500G',
    quantidadeLiquida: '0.5',
    quantidadeLiquidaPd: '0.5',
    fatorConversao: 1.0,
    pesoVariavelPermitido: false,
  },
  {
    id: 203,
    insignia: 'Continente',
    codigoArtigo: '935304',
    descricaoArtigoConcorrente: 'MANTEIGA AMENDOIM WAY UP 500G',
    quantidadeLiquida: '0.5',
    quantidadeLiquidaPd: '0.75',
    fatorConversao: 1.5,
    pesoVariavelPermitido: false,
  },
  {
    id: 204,
    insignia: 'Mercadona',
    codigoArtigo: '512340',
    descricaoArtigoConcorrente: 'AGUA MINERAL NATURAL 1.5L',
    quantidadeLiquida: '1.5',
    quantidadeLiquidaPd: '1.5',
    fatorConversao: 1.0,
    pesoVariavelPermitido: false,
  },
  {
    id: 205,
    insignia: 'Auchan',
    codigoArtigo: '974695',
    descricaoArtigoConcorrente: 'GRANOLA AVEIA SALUTEM 400G',
    quantidadeLiquida: '0.4',
    quantidadeLiquidaPd: '0.4',
    fatorConversao: 1.0,
    pesoVariavelPermitido: false,
  },
];

@Injectable({ providedIn: 'root' })
export class ArtigoConcorrenciaService {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);

  private itemsSignal = signal<ArtigoConcorrencia[]>(this.loadFromStorage());
  public readonly items = this.itemsSignal.asReadonly();

  private get useMock(): boolean {
    return this.appConfig.appConfiguration?.useMockData ?? true;
  }

  private get endpoint(): string {
    return `${this.appConfig.appConfiguration?.apiUrl ?? ''}/backoffice/artigos-concorrencia`;
  }

  private loadFromStorage(): ArtigoConcorrencia[] {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as ArtigoConcorrencia[];
      }
    } catch {
      // Fallback to seed
    }
    return [...SEED_CONCORRENCIA];
  }

  private persist(items: ArtigoConcorrencia[]): void {
    this.itemsSignal.set(items);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }

  public getAll(): Observable<ArtigoConcorrencia[]> {
    if (this.useMock) {
      return of(this.itemsSignal());
    }
    return this.http
      .get<ArtigoConcorrencia[]>(this.endpoint)
      .pipe(tap((list) => this.itemsSignal.set(list)));
  }

  public create(
    payload: Omit<ArtigoConcorrencia, 'id'>,
  ): Observable<ArtigoConcorrencia> {
    if (this.useMock) {
      const nextId =
        Math.max(0, ...this.itemsSignal().map((i) => i.id)) + 1;
      const created: ArtigoConcorrencia = { ...payload, id: nextId };
      this.persist([created, ...this.itemsSignal()]);
      return of(created);
    }
    return this.http.post<ArtigoConcorrencia>(this.endpoint, payload).pipe(
      tap((created) => this.itemsSignal.set([created, ...this.itemsSignal()])),
    );
  }

  public update(
    id: number,
    payload: Partial<ArtigoConcorrencia>,
  ): Observable<ArtigoConcorrencia> {
    if (this.useMock) {
      let updatedItem!: ArtigoConcorrencia;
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
    return this.http
      .put<ArtigoConcorrencia>(`${this.endpoint}/${id}`, payload)
      .pipe(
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
    this.persist([...SEED_CONCORRENCIA]);
  }
}
