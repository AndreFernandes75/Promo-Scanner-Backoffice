import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';

export interface RelatorioPublishedStat {
  key: string;
  size: number;
  lastModified: string | null;
  etag?: string;
}

export interface PowerBiRefreshInfo {
  status: string;
  message?: string;
  refreshType?: string;
  startTime?: string;
  endTime?: string;
  error?: string;
  refreshesToday?: number;
  enabled?: boolean;
}

export interface RelatorioEstadoResponse {
  publishedKey: string;
  published: RelatorioPublishedStat | null;
  powerBi: PowerBiRefreshInfo;
}

export interface RelatorioVersaoItem {
  name: string;
  key: string;
  size: number;
  lastModified: string | null;
}

export interface RelatorioVersoesResponse {
  prefix: string;
  items: RelatorioVersaoItem[];
}

export interface RelatorioPublicarResponse {
  status: string;
  sourceKey: string;
  publishedKey: string;
  historyKey: string;
  publishedBy: string;
  publishedAt: string;
  powerBi: PowerBiRefreshInfo;
}

export interface RelatorioReporResponse {
  status: string;
  historyKey: string;
  publishedKey: string;
  restoredBy: string;
  restoredAt: string;
  powerBi: PowerBiRefreshInfo;
}

@Injectable({
  providedIn: 'root',
})
export class RelatorioPowerBiService {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);

  private get baseUrl(): string {
    return `${this.appConfig.appConfiguration?.apiUrl ?? ''}/relatorio`;
  }

  public getEstado(): Promise<RelatorioEstadoResponse> {
    return firstValueFrom(
      this.http.get<RelatorioEstadoResponse>(`${this.baseUrl}/estado`),
    );
  }

  public getVersoes(): Promise<RelatorioVersoesResponse> {
    return firstValueFrom(
      this.http.get<RelatorioVersoesResponse>(`${this.baseUrl}/versoes`),
    );
  }

  public publicar(
    sourceKey: string,
    semana: string,
  ): Promise<RelatorioPublicarResponse> {
    return firstValueFrom(
      this.http.post<RelatorioPublicarResponse>(`${this.baseUrl}/publicar`, {
        sourceKey,
        semana,
      }),
    );
  }

  public repor(historyKey: string): Promise<RelatorioReporResponse> {
    return firstValueFrom(
      this.http.post<RelatorioReporResponse>(`${this.baseUrl}/repor`, {
        historyKey,
      }),
    );
  }
}
