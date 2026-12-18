import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';

export interface ArtigoNovoItem {
  id: number;
  user_id: number;
  username: string | null;
  ean: string | null;
  codigo_artigo: string | null;
  descricao_artigo: string | null;
  semana: string | null;
  insignia: string | null;
  loja: string | null;
  tipo_marca: string | null;
  conteudo_liquido: string | null;
  umv: string | null;
  pack: string | null;
  preco_regular: number | null;
  preco_promocao: number | null;
  tem_promocao: boolean;
  sem_etiqueta: boolean;
  validado: boolean;
  data_criacao: string | null;
}

export interface ArtigosNovosListResponse {
  semanaAtual: string;
  proximaSemana: string;
  semanasDisponiveis: string[];
  total: number;
  items: ArtigoNovoItem[];
}

export interface AprovarArtigosResponse {
  status: string;
  semanaDestino: string;
  numeroCabaz: string;
  descricaoCabaz: string;
  aprovados: number;
  adicionadosCabaz: number;
  jaExistiam: number;
  codigosGerados?: Record<string, string>;
  ficheirosGerados?: string[];
  avisos?: string[];
}

export interface CabazAtualItem {
  codigo_artigo: string;
  descricao_artigo: string | null;
  tipo_marca: string | null;
  umv: string | null;
  cabazes: string | null;
  tem_relacao: boolean;
}

export interface CabazAtualResponse {
  semana: string;
  proximaSemana: string;
  total: number;
  items: CabazAtualItem[];
}

export interface MapearArtigoResponse {
  status: string;
  artigoNovoId: number;
  codigoArtigo: string;
  descricaoArtigo: string;
  ean: string;
  insignia: string;
  semanaDestino: string;
  ficheirosGerados?: string[];
  avisos?: string[];
}

@Injectable({
  providedIn: 'root',
})
export class ArtigosNovosService {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);

  private get baseUrl(): string {
    return `${this.appConfig.appConfiguration?.apiUrl ?? ''}/backoffice/artigos-novos`;
  }

  public listar(semana?: string): Promise<ArtigosNovosListResponse> {
    let params = new HttpParams();
    if (semana && semana !== 'ALL') {
      params = params.set('semana', semana);
    }
    return firstValueFrom(
      this.http.get<ArtigosNovosListResponse>(this.baseUrl, { params }),
    );
  }

  /** Cabaz da semana atual, para relacionar o artigo novo com um artigo existente. */
  public cabazAtual(insignia?: string | null): Promise<CabazAtualResponse> {
    let params = new HttpParams();
    if (insignia) {
      params = params.set('insignia', insignia);
    }
    return firstValueFrom(
      this.http.get<CabazAtualResponse>(`${this.baseUrl}/cabaz-atual`, { params }),
    );
  }

  /** Aprova o artigo novo mapeando o EAN levantado para um artigo do cabaz atual. */
  public mapear(
    id: number,
    codigoArtigo: string,
    fatorConversao: number,
    pesoVariavel: boolean,
  ): Promise<MapearArtigoResponse> {
    return firstValueFrom(
      this.http.post<MapearArtigoResponse>(`${this.baseUrl}/${id}/mapear`, {
        codigoArtigo,
        fatorConversao,
        pesoVariavel,
        confirmacao: true,
      }),
    );
  }

  public aprovar(
    ids: number[],
    semanaDestino?: string,
    numeroCabaz = '230',
    descricaoCabaz = 'CENTRAL TOTAL',
  ): Promise<AprovarArtigosResponse> {
    return firstValueFrom(
      this.http.post<AprovarArtigosResponse>(`${this.baseUrl}/aprovar`, {
        ids,
        semanaDestino,
        numeroCabaz,
        descricaoCabaz,
      }),
    );
  }
}
