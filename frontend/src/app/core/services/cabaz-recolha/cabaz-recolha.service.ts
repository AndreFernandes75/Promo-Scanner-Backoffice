import { inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { CabazRecolha } from 'core/models';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';

const STORAGE_KEY = 'promoscanner_mock_cabaz_recolha';

const SEED_RECOLHAS: CabazRecolha[] = [
  {
    id: 46391,
    userId: 34,
    username: 'claudia',
    lojaInsigniaId: 66,
    insignia: 'Continente',
    loja: 'Loures',
    semana: '202648',
    cabazSemanalId: 1001,
    codigoArtigo: '906315',
    descricaoArtigo: 'FEIJAO ENCARNADO SECO PD 500G',
    precoRegular: 2.19,
    precoPromocao: null,
    precoConvertido: 1.1,
    precoPromoConvertido: null,
    temPromocao: false,
    recolhido: true,
    semEtiqueta: false,
    pesoVariavel: false,
    dataRecolha: '2026-11-24T15:08:12',
    diaRecolha: '2026-11-24',
    tipoMarca: 'Própria',
    conteudoLiquido: '1',
    umv: 'KG',
    pack: 'UN',
    observacoes: '',
  },
  {
    id: 46392,
    userId: 34,
    username: 'claudia',
    lojaInsigniaId: 66,
    insignia: 'Continente',
    loja: 'Loures',
    semana: '202648',
    cabazSemanalId: 1002,
    codigoArtigo: '935304',
    descricaoArtigo: 'MANTEIGA AMENDOIM GO ACTIVE 750G',
    precoRegular: 2.99,
    precoPromocao: null,
    precoConvertido: 4.49,
    precoPromoConvertido: null,
    temPromocao: false,
    recolhido: true,
    semEtiqueta: false,
    pesoVariavel: false,
    dataRecolha: '2026-11-24T15:11:40',
    diaRecolha: '2026-11-24',
    tipoMarca: 'Própria',
    conteudoLiquido: '0.5',
    umv: 'KG',
    pack: 'UN',
    observacoes: 'Transferido de Mercadona Alverca',
  },
  {
    id: 46393,
    userId: 38,
    username: 'florbela',
    lojaInsigniaId: 42,
    insignia: 'Continente',
    loja: 'Ovar',
    semana: '202648',
    cabazSemanalId: 1003,
    codigoArtigo: '863845',
    descricaoArtigo: 'TORTILHAS MILHO BICENTURY 130G',
    precoRegular: 1.99,
    precoPromocao: 1.49,
    precoConvertido: 1.99,
    precoPromoConvertido: 1.49,
    temPromocao: true,
    recolhido: true,
    semEtiqueta: false,
    pesoVariavel: false,
    dataRecolha: '2026-11-24T11:22:05',
    diaRecolha: '2026-11-24',
    tipoMarca: 'Fornecedor',
    conteudoLiquido: '0.13',
    umv: 'KG',
    pack: 'UN',
    observacoes: 'Campanha 25% desconto direto',
  },
  {
    id: 46394,
    userId: 37,
    username: 'rosa',
    lojaInsigniaId: 19,
    insignia: 'Auchan',
    loja: 'Gondomar',
    semana: '202648',
    cabazSemanalId: 1004,
    codigoArtigo: '974695',
    descricaoArtigo: 'GRANOLA AVEIA SALUTEM 400G',
    precoRegular: 3.49,
    precoPromocao: null,
    precoConvertido: 3.49,
    precoPromoConvertido: null,
    temPromocao: false,
    recolhido: true,
    semEtiqueta: false,
    pesoVariavel: false,
    dataRecolha: '2026-11-24T10:15:33',
    diaRecolha: '2026-11-24',
    tipoMarca: 'Fornecedor',
    conteudoLiquido: '0.4',
    umv: 'KG',
    pack: 'UN',
    observacoes: '',
  },
  {
    id: 46395,
    userId: 34,
    username: 'claudia',
    lojaInsigniaId: 88,
    insignia: 'Mercadona',
    loja: 'Alverca',
    semana: '202648',
    cabazSemanalId: 1005,
    codigoArtigo: '512340',
    descricaoArtigo: 'AGUA MINERAL VIMEIRO 1.5L',
    precoRegular: 0.58,
    precoPromocao: null,
    precoConvertido: 0.58,
    precoPromoConvertido: null,
    temPromocao: false,
    recolhido: true,
    semEtiqueta: false,
    pesoVariavel: false,
    dataRecolha: '2026-11-23T16:40:00',
    diaRecolha: '2026-11-23',
    tipoMarca: 'Fornecedor',
    conteudoLiquido: '1.5',
    umv: 'LT',
    pack: 'UN',
    observacoes: '',
  },
  {
    id: 46396,
    userId: 41,
    username: 'madeira_shopper',
    lojaInsigniaId: 91,
    insignia: 'Continente Madeira',
    loja: 'Funchal',
    semana: '202648',
    cabazSemanalId: 1001,
    codigoArtigo: '906315',
    descricaoArtigo: 'FEIJAO ENCARNADO SECO PD 500G',
    precoRegular: 1.25,
    precoPromocao: null,
    precoConvertido: 1.25,
    precoPromoConvertido: null,
    temPromocao: false,
    recolhido: true,
    semEtiqueta: false,
    pesoVariavel: false,
    dataRecolha: '2026-11-24T14:02:18',
    diaRecolha: '2026-11-24',
    tipoMarca: 'Própria',
    conteudoLiquido: '0.5',
    umv: 'KG',
    pack: 'UN',
    observacoes: 'Isolamento Continente Madeira (500g)',
  },
  {
    id: 46397,
    userId: 38,
    username: 'florbela',
    lojaInsigniaId: 42,
    insignia: 'Continente',
    loja: 'Ovar',
    semana: '202648',
    cabazSemanalId: 1006,
    codigoArtigo: '780112',
    descricaoArtigo: 'CREME HIDRATANTE CERAVE 340G',
    precoRegular: null,
    precoPromocao: null,
    precoConvertido: null,
    precoPromoConvertido: null,
    temPromocao: false,
    recolhido: true,
    semEtiqueta: true,
    pesoVariavel: false,
    dataRecolha: '2026-11-24T12:04:50',
    diaRecolha: '2026-11-24',
    tipoMarca: 'Fornecedor',
    conteudoLiquido: '0.34',
    umv: 'KG',
    pack: 'UN',
    observacoes: 'Artigo em prateleira sem etiqueta de preço',
  },
];

@Injectable({ providedIn: 'root' })
export class CabazRecolhaService {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);

  private itemsSignal = signal<CabazRecolha[]>([]);
  public readonly items = this.itemsSignal.asReadonly();

  private get useMock(): boolean {
    return false;
  }

  private get endpoint(): string {
    return `${this.appConfig.appConfiguration?.apiUrl ?? ''}/backoffice/cabaz-recolha`;
  }

  public getSemanas(): Observable<string[]> {
    if (this.useMock) {
      return of(['202648']);
    }
    return this.http.get<string[]>(`${this.endpoint}/semanas`);
  }

  private loadFromStorage(): CabazRecolha[] {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as CabazRecolha[];
      }
    } catch {
      // Fallback to seed
    }
    return [...SEED_RECOLHAS];
  }

  private persist(items: CabazRecolha[]): void {
    this.itemsSignal.set(items);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }

  public getAll(
    semana?: string,
    dateFrom?: string,
    dateTo?: string,
  ): Observable<CabazRecolha[]> {
    if (this.useMock) {
      return of(this.itemsSignal());
    }
    let params = new HttpParams();
    if (semana) {
      params = params.set('semana', semana);
    }
    if (dateFrom) {
      params = params.set('dateFrom', dateFrom);
    }
    if (dateTo) {
      params = params.set('dateTo', dateTo);
    }
    return this.http
      .get<CabazRecolha[]>(this.endpoint, { params })
      .pipe(tap((list) => this.itemsSignal.set(list)));
  }

  public create(payload: Omit<CabazRecolha, 'id'>): Observable<CabazRecolha> {
    if (this.useMock) {
      const nextId =
        Math.max(0, ...this.itemsSignal().map((i) => i.id)) + 1;
      const created: CabazRecolha = { ...payload, id: nextId };
      this.persist([created, ...this.itemsSignal()]);
      return of(created);
    }
    return this.http.post<CabazRecolha>(this.endpoint, payload).pipe(
      tap((created) => this.itemsSignal.set([created, ...this.itemsSignal()])),
    );
  }

  public update(id: number, payload: Partial<CabazRecolha>): Observable<CabazRecolha> {
    if (this.useMock) {
      let updatedItem!: CabazRecolha;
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
    return this.http.put<CabazRecolha>(`${this.endpoint}/${id}`, payload).pipe(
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
    this.persist([...SEED_RECOLHAS]);
  }
}
