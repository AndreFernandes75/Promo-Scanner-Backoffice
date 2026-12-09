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
