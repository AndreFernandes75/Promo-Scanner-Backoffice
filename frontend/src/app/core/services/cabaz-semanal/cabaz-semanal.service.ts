import { inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { CabazSemanal } from 'core/models';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';

const STORAGE_KEY = 'promoscanner_mock_cabaz_semanal';

const SEED_CABAZ: CabazSemanal[] = [
  {
    id: 1001,
    semana: '202648',
    numeroCabaz: '230',
    descricaoCabaz: 'Central Total',
    codigoArtigo: '906315',
    descricaoArtigo: 'FEIJAO ENCARNADO SECO PD 500G',
    tipoMarca: 'Própria',
    quantidadeLiquida: '0.5',
    umv: 'KG',
    descricaoArea: 'Mercearia',
    descricaoDivisao: 'Mercearia Salgada',
    descricaoFamilia: 'Leguminosas',
    descricaoCategoria: 'Feijão Seco',
    descricaoSubCategoria: 'Feijão Encarnado',
  },
  {
    id: 1002,
    semana: '202648',
    numeroCabaz: '230',
    descricaoCabaz: 'Central Total',
    codigoArtigo: '935304',
    descricaoArtigo: 'MANTEIGA AMENDOIM GO ACTIVE 750G',
    tipoMarca: 'Própria',
    quantidadeLiquida: '0.75',
    umv: 'KG',
    descricaoArea: 'Mercearia',
    descricaoDivisao: 'Mercearia Doce',
    descricaoFamilia: 'Cremes de Barrar',
    descricaoCategoria: 'Manteiga Amendoim',
    descricaoSubCategoria: 'Natural',
  },
  {
    id: 1003,
    semana: '202648',
    numeroCabaz: '230',
    descricaoCabaz: 'Central Total',
    codigoArtigo: '863845',
    descricaoArtigo: 'TORTILHAS MILHO BICENTURY 130G',
    tipoMarca: 'Fornecedor',
    quantidadeLiquida: '0.13',
    umv: 'KG',
    descricaoArea: 'Mercearia',
    descricaoDivisao: 'Saudável',
    descricaoFamilia: 'Tortilhas',
    descricaoCategoria: 'Milho',
    descricaoSubCategoria: 'Clássicas',
  },
  {
    id: 1004,
    semana: '202648',
    numeroCabaz: '230',
    descricaoCabaz: 'Central Total',
    codigoArtigo: '974695',
    descricaoArtigo: 'GRANOLA AVEIA SALUTEM 400G',
    tipoMarca: 'Fornecedor',
    quantidadeLiquida: '0.4',
    umv: 'KG',
    descricaoArea: 'Mercearia',
    descricaoDivisao: 'Pequeno Almoço',
    descricaoFamilia: 'Cereais',
    descricaoCategoria: 'Granola',
    descricaoSubCategoria: 'Aveia',
  },
  {
    id: 1005,
    semana: '202648',
    numeroCabaz: '230',
    descricaoCabaz: 'Central Total',
    codigoArtigo: '512340',
    descricaoArtigo: 'AGUA MINERAL VIMEIRO 1.5L',
    tipoMarca: 'Fornecedor',
    quantidadeLiquida: '1.5',
    umv: 'LT',
    descricaoArea: 'Bebidas',
    descricaoDivisao: 'Águas',
    descricaoFamilia: 'Águas Lisas',
    descricaoCategoria: '1.5 Litros',
    descricaoSubCategoria: 'Garrafa',
  },
  {
    id: 1006,
    semana: '202648',
    numeroCabaz: '184',
    descricaoCabaz: 'Parafarmácia Wells',
    codigoArtigo: '780112',
    descricaoArtigo: 'CREME HIDRATANTE CERAVE 340G',
    tipoMarca: 'Fornecedor',
    quantidadeLiquida: '0.34',
    umv: 'KG',
    descricaoArea: 'Parafarmácia',
    descricaoDivisao: 'Dermocosmética',
    descricaoFamilia: 'Hidratação',
    descricaoCategoria: 'Corpo',
    descricaoSubCategoria: 'Pele Seca',
  },
];

@Injectable({ providedIn: 'root' })
export class CabazSemanalService {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);

  private itemsSignal = signal<CabazSemanal[]>(this.loadFromStorage());
  public readonly items = this.itemsSignal.asReadonly();

  private get useMock(): boolean {
    return this.appConfig.appConfiguration?.useMockData ?? true;
  }

  private get endpoint(): string {
    return `${this.appConfig.appConfiguration?.apiUrl ?? ''}/backoffice/cabaz-semanal`;
  }

  public getSemanas(): Observable<string[]> {
    if (this.useMock) {
      return of(['202648']);
    }
    return this.http.get<string[]>(`${this.endpoint}/semanas`);
  }

  private loadFromStorage(): CabazSemanal[] {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as CabazSemanal[];
      }
    } catch {
      // Fallback to seed
    }
    return [...SEED_CABAZ];
  }

  private persist(items: CabazSemanal[]): void {
    this.itemsSignal.set(items);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }

  public getAll(semana?: string): Observable<CabazSemanal[]> {
    if (this.useMock) {
      return of(this.itemsSignal());
    }
    let params = new HttpParams();
    if (semana) {
      params = params.set('semana', semana);
    }
    return this.http
      .get<CabazSemanal[]>(this.endpoint, { params })
      .pipe(tap((list) => this.itemsSignal.set(list)));
  }

  public create(payload: Omit<CabazSemanal, 'id'>): Observable<CabazSemanal> {
    if (this.useMock) {
      const nextId =
        Math.max(0, ...this.itemsSignal().map((i) => i.id)) + 1;
      const created: CabazSemanal = { ...payload, id: nextId };
      this.persist([created, ...this.itemsSignal()]);
      return of(created);
    }
    return this.http.post<CabazSemanal>(this.endpoint, payload).pipe(
      tap((created) => this.itemsSignal.set([created, ...this.itemsSignal()])),
    );
  }

  public update(id: number, payload: Partial<CabazSemanal>): Observable<CabazSemanal> {
    if (this.useMock) {
      let updatedItem!: CabazSemanal;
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
    return this.http.put<CabazSemanal>(`${this.endpoint}/${id}`, payload).pipe(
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
    this.persist([...SEED_CABAZ]);
  }
}
