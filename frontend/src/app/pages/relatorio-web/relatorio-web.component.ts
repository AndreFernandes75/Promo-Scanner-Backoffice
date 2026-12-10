import { Component, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faChartColumn,
  faDownload,
  faRotate,
} from '@fortawesome/free-solid-svg-icons';
import { firstValueFrom } from 'rxjs';
import { AppConfigurationService, AuthService } from 'core';
import { ButtonComponent, LoadingIndicatorComponent } from 'shared';

type InsigniaKey = 'CNT' | 'LIDL' | 'MCD' | 'AUCHAN' | 'ITM' | 'ALDI';
type InsigniaFilter = 'ALL' | InsigniaKey;
type ReportTab =
  | 'RESUMO'
  | 'AREA'
  | 'DIRETOR'
  | 'GESTOR'
  | 'PVP'
  | 'LEVANTAMENTO';

interface ArtigoWeb {
  chave: string;
  codigo: string;
  descricao: string;
  umv: string;
  tipoMarca: string;
  codArea?: string;
  area: string;
  codDivisao?: string;
  divisao: string;
  categoria: string;
  subCategoria?: string;
  gestor: string;
  diretor: string;
  peso: number | null;
  pd: number | null;
  precos: Record<InsigniaKey, number | null>;
  promos?: Record<'PD' | InsigniaKey, boolean>;
  convertido?: Record<InsigniaKey, boolean>;
  descs?: Record<InsigniaKey, string>;
  historico?: Record<'PD' | InsigniaKey, (number | null)[]>;
  idx?: Record<InsigniaKey, number[]>;
  vars: Record<InsigniaKey, number | null>;
  semanasHel: Record<'CNT' | 'LIDL' | 'MCD', number | null>;
}

interface LevantamentoWeb {
  chave: string;
  semana: string;
  codigo: string;
  descricao: string;
  umv: string;
  tipoMarca: string;
  insignia: string;
  loja: string;
  pvpPdPromo?: number | null;
  pvpPdPrat?: number | null;
  pvpPrateleira: number | null;
  pvpConvertido: number | null;
  pvpPromo: number | null;
  pvpConvPromo: number | null;
  promoConc?: boolean;
  promoPd?: boolean;
  descConcorrente: string;
  obs: string;
  diretor: string;
  gestor: string;
  area: string;
}

interface RelatorioSemanaItem {
  semanaNum: number;
  semanaLabel: string;
  key: string;
  name: string;
  updatedAt: string | null;
  atual: boolean;
}

interface RelatorioWebResponse {
  semana: string;
  updatedAt: string | null;
  totalArtigos: number;
  totalLevantamentos: number;
  artigos: ArtigoWeb[];
  levantamentos: LevantamentoWeb[];
}

interface GroupMetric {
  label: string;
  total: number | null;
  mdd: number | null;
  mdf: number | null;
  pereciveis: number | null;
  count: number;
  highs: number;
  equals: number;
  lows: number;
}

@Component({
  selector: 'app-relatorio-web',
  standalone: true,
  imports: [
    FormsModule,
    FontAwesomeModule,
    ButtonComponent,
    LoadingIndicatorComponent,
  ],
  template: `
    @if (!selectedReportKey()) {
      <!-- Ecrã de Seleção de Semanas (estilo Portal Pingo Doce) -->
      <div class="flex min-h-[calc(100vh-110px)] flex-col items-center justify-center bg-slate-50 px-5 py-10">
        <div class="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
          <fa-icon [icon]="faChartColumn" class="text-2xl"></fa-icon>
        </div>

        <h1 class="text-center text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Bem-vindo, <span class="text-emerald-600">Pingo Doce!</span>
        </h1>
        <p class="mt-2 text-center text-sm text-slate-500">
          Aqui estão os relatórios compilados:
        </p>

        @if (errorMsg()) {
          <div class="mt-6 max-w-md rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-800">
            {{ errorMsg() }}
          </div>
        }

        @if (isLoadingSemanas()) {
          <div class="mt-10">
            <app-loading-indicator></app-loading-indicator>
          </div>
        } @else {
          <div class="mt-9 grid w-full max-w-2xl grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
            @for (item of semanasList(); track item.key) {
              <button
                type="button"
                (click)="openSemana(item)"
                class="group relative flex flex-col items-center justify-center rounded-2xl border px-6 py-7 transition-all hover:-translate-y-0.5 hover:shadow-md"
                [class]="
                  item.atual
                    ? 'border-emerald-500 bg-emerald-50/80 shadow-sm hover:bg-emerald-50'
                    : 'border-slate-200/80 bg-white shadow-sm hover:border-emerald-300'
                "
              >
                @if (item.atual) {
                  <span class="absolute -top-2.5 rounded-full bg-emerald-600 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                    ATUAL
                  </span>
                }
                <span
                  class="text-[11px] font-bold uppercase tracking-widest"
                  [class]="item.atual ? 'text-emerald-700' : 'text-slate-400'"
                >
                  SEMANA
                </span>
                <span
                  class="mt-1 text-3xl font-extrabold"
                  [class]="item.atual ? 'text-emerald-800' : 'text-slate-600 group-hover:text-emerald-700'"
                >
                  {{ item.semanaLabel }}
                </span>
              </button>
            }
          </div>

          @if (semanasList().length === 0) {
            <p class="mt-8 text-sm text-slate-500">
              Ainda não existem relatórios publicados. Carrega e publica um ficheiro em Ficheiros &amp; Relatórios.
            </p>
          }
        }

        <!-- Rodapé institucional -->
        <div class="mt-12 inline-flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-3 shadow-sm">
          <img src="assets/logos/pingo_doce.png" alt="Pingo Doce" class="h-7 object-contain" />
          <span class="h-6 w-px bg-slate-200"></span>
          <div class="flex items-center gap-2 text-xs text-slate-500">
            <span>Powered by</span>
            <img src="assets/logos/levelsource.png" alt="Levelsource" class="h-6 object-contain" />
            <span>· © 2026</span>
          </div>
        </div>
      </div>
    } @else {
    <div class="mx-auto max-w-[1440px] p-5">
      <!-- Cabeçalho -->
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="flex flex-wrap items-center gap-3">
            <button
              type="button"
              (click)="backToSemanas()"
              class="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 shadow-sm transition hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700"
            >
              ← Semanas
            </button>
            <h1 class="text-2xl font-bold text-primary-700">
              Relatório Semanal de Preços
            </h1>
            @if (semana()) {
              <span
                class="rounded-full bg-primary-100 px-3 py-0.5 text-xs font-bold text-primary-800"
              >
                Semana {{ semana() }}
              </span>
            }
            <span class="text-xs text-gray-500">
              {{ totalArtigos() }} artigos · {{ totalLevantamentos() }} recolhas
            </span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Seletor multi-insígnia com opção TODAS + Limpar + logos oficiais -->
          <div
            class="flex flex-wrap overflow-hidden rounded-lg border border-gray-300 bg-white text-xs font-bold"
          >
            <button
              type="button"
              (click)="clearInsignias()"
              class="px-3 py-1.5 transition"
              [class]="
                selectedInsignias().size === 0
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              "
            >
              TODAS
            </button>
            @for (ins of insignias; track ins) {
              <button
                type="button"
                (click)="toggleInsignia(ins)"
                class="flex items-center gap-1.5 border-l border-gray-200 px-3 py-1.5 transition"
                [class]="
                  isInsigniaSelected(ins)
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                "
              >
                <img
                  [src]="insigniaLogo(ins)"
                  [alt]="ins"
                  class="h-4 w-4 rounded-sm bg-white object-contain p-0.5"
                />
                <span>{{ ins }}</span>
              </button>
            }
          </div>

          <button
            type="button"
            (click)="clearInsignias()"
            [disabled]="selectedInsignias().size === 0"
            class="rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition"
            [class]="
              selectedInsignias().size > 0
                ? 'border-red-200 bg-white text-red-600 hover:border-red-300 hover:bg-red-50'
                : 'cursor-default border-gray-200 bg-gray-50 text-gray-300'
            "
          >
            Limpar
          </button>

          <app-button
            [isSecondary]="true"
            [leftIcon]="faRotate"
            label="Atualizar"
            (buttonClick)="load(true)"
          ></app-button>
        </div>
      </div>

      <!-- Abas (as 6 páginas do Power BI) -->
      <div
        class="mb-4 flex flex-wrap gap-1 border-b border-gray-200 pb-2 text-xs font-bold"
      >
        @for (t of tabs; track t.id) {
          <button
            type="button"
            (click)="activeTab.set(t.id)"
            class="rounded-lg px-3.5 py-2 transition"
            [class]="
              activeTab() === t.id
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white text-gray-700 hover:bg-primary-50'
            "
          >
            {{ t.label }}
          </button>
        }
      </div>

      <!-- Barra de Filtros Globais -->
      <div
        class="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-gray-200 bg-white p-3 text-xs shadow-sm md:grid-cols-7"
      >
        <select
          [ngModel]="filterDiretor()"
          (ngModelChange)="filterDiretor.set($event)"
          class="rounded-lg border border-gray-300 px-2.5 py-1.5"
        >
          <option value="">Todos os Diretores</option>
          @for (d of diretorOptions(); track d) {
            <option [value]="d">{{ d }}</option>
          }
        </select>

        <select
          [ngModel]="filterGestor()"
          (ngModelChange)="filterGestor.set($event)"
          class="rounded-lg border border-gray-300 px-2.5 py-1.5"
        >
          <option value="">Todos os Gestores</option>
          @for (g of gestorOptions(); track g) {
            <option [value]="g">{{ g }}</option>
          }
        </select>

        <select
          [ngModel]="filterArea()"
          (ngModelChange)="filterArea.set($event)"
          class="rounded-lg border border-gray-300 px-2.5 py-1.5"
        >
          <option value="">Todas as Áreas</option>
          @for (a of areaOptions(); track a) {
            <option [value]="a">{{ a }}</option>
          }
        </select>

        <select
          [ngModel]="filterMarca()"
          (ngModelChange)="filterMarca.set($event)"
          class="rounded-lg border border-gray-300 px-2.5 py-1.5"
        >
          <option value="">Todas as Marcas</option>
          <option value="PROPRIA">Marca Própria (MDD)</option>
          <option value="FORNECEDOR">Marca Fornecedor (MDF)</option>
        </select>

        <select
          [ngModel]="filterUmv()"
          (ngModelChange)="filterUmv.set($event)"
          class="rounded-lg border border-gray-300 px-2.5 py-1.5"
        >
          <option value="">UMV (Todas)</option>
          @for (u of umvOptions(); track u) {
            <option [value]="u">{{ u }}</option>
          }
        </select>

        <select
          [ngModel]="filterPosicao()"
          (ngModelChange)="filterPosicao.set($event)"
          class="rounded-lg border border-gray-300 px-2.5 py-1.5"
        >
          <option value="">Posição (Todas)</option>
          <option value="HIGH">HIGH (PD mais caro)</option>
          <option value="EQUAL">EQUAL (Igual)</option>
          <option value="LOW">LOW (PD mais barato)</option>
        </select>

        <input
          type="text"
          [ngModel]="searchText()"
          (ngModelChange)="searchText.set($event)"
          placeholder="Pesquisar código ou artigo..."
          class="rounded-lg border border-gray-300 px-2.5 py-1.5"
        />
      </div>

      @if (errorMsg()) {
        <div
          class="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {{ errorMsg() }}
        </div>
      }

      @if (isLoading()) {
        <app-loading-indicator></app-loading-indicator>
      } @else {
        <!-- TAB 1: RESUMO -->
        @if (activeTab() === 'RESUMO') {
          <!-- Card Posicionamento Global (HIGHS / EQUALS / LOWS) -->
          <div class="mb-5 rounded-xl border border-gray-200 bg-white px-6 py-4 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-500">
                Posicionamento Global ({{ insigniaLabel() }})
              </div>
              <div class="flex flex-wrap items-center gap-3 text-xs font-bold">
                <span class="rounded-md bg-red-100 px-2.5 py-1 text-red-700">
                  HIGHS: {{ resumoKpi().highs }}
                  ({{ resumoKpi().count ? ((resumoKpi().highs / resumoKpi().count) * 100).toFixed(1) : '0.0' }}%)
                </span>
                <span class="rounded-md bg-gray-100 px-2.5 py-1 text-gray-700">
                  EQUALS: {{ resumoKpi().equals }}
                  ({{ resumoKpi().count ? ((resumoKpi().equals / resumoKpi().count) * 100).toFixed(1) : '0.0' }}%)
                </span>
                <span class="rounded-md bg-emerald-100 px-2.5 py-1 text-emerald-700">
                  LOWS: {{ resumoKpi().lows }}
                  ({{ resumoKpi().count ? ((resumoKpi().lows / resumoKpi().count) * 100).toFixed(1) : '0.0' }}%)
                </span>
              </div>
            </div>
            @if (resumoKpi().count > 0) {
              <div class="mt-3 flex h-3.5 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  class="bg-red-500 transition-all"
                  [style.width.%]="(resumoKpi().highs / resumoKpi().count) * 100"
                  [title]="'HIGHS: ' + resumoKpi().highs"
                ></div>
                <div
                  class="bg-gray-400 transition-all"
                  [style.width.%]="(resumoKpi().equals / resumoKpi().count) * 100"
                  [title]="'EQUALS: ' + resumoKpi().equals"
                ></div>
                <div
                  class="bg-emerald-500 transition-all"
                  [style.width.%]="(resumoKpi().lows / resumoKpi().count) * 100"
                  [title]="'LOWS: ' + resumoKpi().lows"
                ></div>
              </div>
            }
          </div>

          <!-- Gráfico Empilhado: Índices c/ Promoções por Insígnia (estilo Power BI) -->
          <div class="mb-5 rounded-xl border border-gray-200 bg-white px-6 py-6 shadow-sm">
            <div class="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-base font-bold text-gray-800">
                Índices c/ Promoções por Insígnia
              </h2>
              <div class="flex flex-wrap items-center gap-4 text-xs font-semibold text-gray-600">
                <span class="inline-flex items-center gap-1.5">
                  <span class="inline-block h-3 w-3 rounded-sm" style="background:#93c5fd"></span>
                  <span>Total</span>
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <span class="inline-block h-3 w-3 rounded-sm" style="background:#60a5fa"></span>
                  <span>MDD</span>
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <span class="inline-block h-3 w-3 rounded-sm" style="background:#2563eb"></span>
                  <span>MDF</span>
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <span class="inline-block h-3 w-3 rounded-sm" style="background:#1e3a8a"></span>
                  <span>Perecíveis</span>
                </span>
              </div>
            </div>
            <div class="mx-auto flex max-w-5xl items-end justify-center gap-3 overflow-x-auto pb-1 sm:gap-6">
              @for (row of byInsignia(); track row.label) {
                <div class="group flex w-16 shrink-0 flex-col items-center sm:w-20">
                  <div class="flex w-full flex-col divide-y divide-white/25 overflow-hidden rounded-lg shadow-md transition-transform group-hover:-translate-y-0.5">
                    <!-- Topo: Total (#93c5fd) -->
                    <div
                      class="flex h-12 items-center justify-center text-sm font-extrabold text-slate-900"
                      style="background:#93c5fd"
                      [title]="'Total: ' + fmtIndex(row.total)"
                    >
                      {{ row.total != null ? row.total.toFixed(0) : '—' }}
                    </div>
                    <!-- 2º: MDD (#60a5fa) -->
                    <div
                      class="flex h-12 items-center justify-center text-sm font-extrabold text-slate-900"
                      style="background:#60a5fa"
                      [title]="'MDD: ' + fmtIndex(row.mdd)"
                    >
                      {{ row.mdd != null ? row.mdd.toFixed(0) : '—' }}
                    </div>
                    <!-- 3º: MDF (#2563eb) -->
                    <div
                      class="flex h-12 items-center justify-center text-sm font-extrabold text-white"
                      style="background:#2563eb"
                      [title]="'MDF: ' + fmtIndex(row.mdf)"
                    >
                      {{ row.mdf != null ? row.mdf.toFixed(0) : '—' }}
                    </div>
                    <!-- Base: Perecíveis (#1e3a8a) -->
                    <div
                      class="flex h-12 items-center justify-center text-sm font-extrabold text-white"
                      style="background:#1e3a8a"
                      [title]="'Perecíveis: ' + fmtIndex(row.pereciveis)"
                    >
                      {{ row.pereciveis != null ? row.pereciveis.toFixed(0) : '—' }}
                    </div>
                  </div>
                  <div class="mt-3 flex h-11 items-center justify-center">
                    <img
                      [src]="insigniaLogo(row.label)"
                      [alt]="row.label"
                      class="max-h-10 max-w-[64px] object-contain"
                    />
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Linha 1: Índice por Insígnia + Posicionamento por Insígnia (HIGHS % / EQUALS % / LOWS %) -->
          <div class="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <h2 class="mb-3 text-sm font-bold text-gray-800">
                Índice por Insígnia
              </h2>
              <table class="min-w-full divide-y divide-gray-200 text-xs">
                <thead class="bg-primary-600 text-white">
                  <tr>
                    <th class="px-2 py-2 text-center">Insígnia</th>
                    <th class="px-2 py-2 text-center">Índice c/ Promoções</th>
                    <th class="px-2 py-2 text-center">Índice c/ Promoções MDD</th>
                    <th class="px-2 py-2 text-center">Índice c/ Promoções MDF</th>
                    <th class="px-2 py-2 text-center">Índice c/ Promoções Perecíveis</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  @for (row of byInsignia(); track row.label) {
                    <tr class="hover:bg-primary-50/40">
                      <td class="px-2 py-2 text-center">
                        <div class="flex items-center justify-center">
                          <img
                            [src]="insigniaLogo(row.label)"
                            [alt]="row.label"
                            [title]="row.label"
                            class="h-6 max-w-[44px] object-contain"
                          />
                        </div>
                      </td>
                      <td class="px-2 py-2 text-center font-bold text-gray-900">
                        {{ row.total != null ? row.total.toFixed(0) : '—' }}
                      </td>
                      <td class="px-2 py-2 text-center font-bold text-gray-900">
                        {{ row.mdd != null ? row.mdd.toFixed(0) : '—' }}
                      </td>
                      <td class="px-2 py-2 text-center font-bold text-gray-900">
                        {{ row.mdf != null ? row.mdf.toFixed(0) : '—' }}
                      </td>
                      <td class="px-2 py-2 text-center font-bold text-gray-900">
                        {{ row.pereciveis != null ? row.pereciveis.toFixed(0) : '—' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <!-- Posicionamento por Insígnia (HIGHS % / EQUALS % / LOWS %) -->
            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div class="mb-3 flex items-center justify-between gap-2">
                <h2 class="text-sm font-bold text-gray-800">
                  Posicionamento por Insígnia
                </h2>
                <div class="inline-flex overflow-hidden rounded-md border border-gray-300 text-[11px] font-bold">
                  <button
                    type="button"
                    (click)="showPctResumo.set(false)"
                    class="px-2 py-0.5 transition"
                    [class]="!showPctResumo() ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'"
                  >
                    Nº
                  </button>
                  <button
                    type="button"
                    (click)="showPctResumo.set(true)"
                    class="border-l border-gray-300 px-2 py-0.5 transition"
                    [class]="showPctResumo() ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'"
                  >
                    %
                  </button>
                </div>
              </div>
              <table class="min-w-full divide-y divide-gray-200 text-xs">
                <thead class="bg-primary-600 text-white">
                  <tr>
                    <th class="px-2 py-2 text-center">Insígnia</th>
                    <th class="px-2 py-2 text-center">{{ showPctResumo() ? 'HIGHS %' : 'HIGHS' }}</th>
                    <th class="px-2 py-2 text-center">{{ showPctResumo() ? 'EQUALS %' : 'EQUALS' }}</th>
                    <th class="px-2 py-2 text-center">{{ showPctResumo() ? 'LOWS %' : 'LOWS' }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  @for (row of byInsignia(); track row.label) {
                    <tr class="hover:bg-primary-50/40">
                      <td class="px-2 py-2 text-center">
                        <div class="flex items-center justify-center">
                          <img
                            [src]="insigniaLogo(row.label)"
                            [alt]="row.label"
                            [title]="row.label"
                            class="h-6 max-w-[44px] object-contain"
                          />
                        </div>
                      </td>
                      <td class="px-2 py-2 text-center font-bold text-red-600">
                        {{ fmtHelCount(row.highs, row.count) }}
                      </td>
                      <td class="px-2 py-2 text-center font-bold text-gray-700">
                        {{ fmtHelCount(row.equals, row.count) }}
                      </td>
                      <td class="px-2 py-2 text-center font-bold text-emerald-600">
                        {{ fmtHelCount(row.lows, row.count) }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <!-- Linha 2: Diretores + Gestores (HIGHS / EQ / LOWS) -->
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div class="mb-3 flex items-center justify-between gap-2">
                <h2 class="text-sm font-bold text-gray-800">
                  Índice por Diretor ({{ insigniaLabel() }})
                </h2>
                <div class="inline-flex overflow-hidden rounded-md border border-gray-300 text-[11px] font-bold">
                  <button
                    type="button"
                    (click)="showPctResumo.set(false)"
                    class="px-2 py-0.5 transition"
                    [class]="!showPctResumo() ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'"
                  >
                    Nº
                  </button>
                  <button
                    type="button"
                    (click)="showPctResumo.set(true)"
                    class="border-l border-gray-300 px-2 py-0.5 transition"
                    [class]="showPctResumo() ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'"
                  >
                    %
                  </button>
                </div>
              </div>
              <div class="max-h-80 overflow-y-auto">
                <table class="min-w-full divide-y divide-gray-200 text-xs">
                  <thead class="sticky top-0 bg-primary-600 text-white">
                    <tr>
                      <th class="px-2.5 py-2 text-left">Diretor</th>
                      <th class="px-2 py-2 text-right">HIGH</th>
                      <th class="px-2 py-2 text-right">EQ</th>
                      <th class="px-2 py-2 text-right">LOW</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-100">
                    @for (row of byDiretor(); track row.label) {
                      <tr class="hover:bg-primary-50/40">
                        <td class="px-2.5 py-2 font-medium">{{ row.label }}</td>
                        <td class="px-2 py-2 text-right font-semibold text-red-600">
                          {{ fmtHelCount(row.highs, row.count) }}
                        </td>
                        <td class="px-2 py-2 text-right text-gray-600">
                          {{ fmtHelCount(row.equals, row.count) }}
                        </td>
                        <td class="px-2 py-2 text-right font-semibold text-emerald-600">
                          {{ fmtHelCount(row.lows, row.count) }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>

            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div class="mb-3 flex items-center justify-between gap-2">
                <h2 class="text-sm font-bold text-gray-800">
                  Índice por Gestor ({{ insigniaLabel() }})
                </h2>
                <div class="inline-flex overflow-hidden rounded-md border border-gray-300 text-[11px] font-bold">
                  <button
                    type="button"
                    (click)="showPctResumo.set(false)"
                    class="px-2 py-0.5 transition"
                    [class]="!showPctResumo() ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'"
                  >
                    Nº
                  </button>
                  <button
                    type="button"
                    (click)="showPctResumo.set(true)"
                    class="border-l border-gray-300 px-2 py-0.5 transition"
                    [class]="showPctResumo() ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'"
                  >
                    %
                  </button>
                </div>
              </div>
              <div class="max-h-80 overflow-y-auto">
                <table class="min-w-full divide-y divide-gray-200 text-xs">
                  <thead class="sticky top-0 bg-primary-600 text-white">
                    <tr>
                      <th class="px-2.5 py-2 text-left">Gestor</th>
                      <th class="px-2 py-2 text-right">HIGH</th>
                      <th class="px-2 py-2 text-right">EQ</th>
                      <th class="px-2 py-2 text-right">LOW</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-100">
                    @for (row of byGestor(); track row.label) {
                      <tr class="hover:bg-primary-50/40">
                        <td class="px-2.5 py-2 font-medium">{{ row.label }}</td>
                        <td class="px-2 py-2 text-right font-semibold text-red-600">
                          {{ fmtHelCount(row.highs, row.count) }}
                        </td>
                        <td class="px-2 py-2 text-right text-gray-600">
                          {{ fmtHelCount(row.equals, row.count) }}
                        </td>
                        <td class="px-2 py-2 text-right font-semibold text-emerald-600">
                          {{ fmtHelCount(row.lows, row.count) }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        }

        <!-- TABS 2, 3, 4: DETALHE POR ÁREA / DIRETOR / GESTOR (ESTILO POWER BI) -->
        @if (
          activeTab() === 'AREA' ||
          activeTab() === 'DIRETOR' ||
          activeTab() === 'GESTOR'
        ) {
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <!-- Painel Esquerdo: Checklist de seleção -->
            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:col-span-3"
            >
              <div class="mb-3 flex items-center justify-between border-b border-gray-100 pb-2">
                <h2 class="text-sm font-bold text-gray-800">
                  {{ detailSelectorTitle() }}
                </h2>
                <span class="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-700">
                  {{ selectedDetailCount() }}/{{ detailOptions().length }}
                </span>
              </div>

              <div class="mb-2 flex items-center gap-1.5">
                <button
                  type="button"
                  (click)="selectAllDetail()"
                  class="flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition"
                  [class]="
                    isAllDetailSelected()
                      ? 'border-primary-600 bg-primary-50 text-primary-800'
                      : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-primary-50'
                  "
                >
                  Selecionar tudo
                </button>
                <button
                  type="button"
                  (click)="clearDetailSelection()"
                  class="flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                >
                  Limpar seleção
                </button>
              </div>

              <div class="max-h-[64vh] space-y-1 overflow-y-auto pr-1 text-xs">
                @for (opt of detailOptions(); track opt) {
                  <label
                    class="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-gray-700 transition hover:bg-primary-50/70"
                    [class]="isDetailSelected(opt) && !isAllDetailSelected() ? 'bg-primary-50/50 font-semibold text-primary-900' : ''"
                  >
                    <input
                      type="checkbox"
                      [checked]="isDetailSelected(opt)"
                      (change)="toggleDetailItem(opt)"
                      class="h-3.5 w-3.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span class="truncate" [title]="opt">{{ opt }}</span>
                  </label>
                }
              </div>
            </div>

            <!-- Painel Direito: 1 Gráfico Hero (Total) + 2 Gráficos lado a lado (MDD e MDF) -->
            <div class="space-y-5 lg:col-span-9">
              <!-- Gráfico Principal: Índice c/ Promoções -->
              <div class="rounded-xl border border-gray-200 bg-white px-6 py-5 shadow-sm">
                <h3 class="mb-4 text-center text-sm font-bold text-gray-800">
                  Índice c/ Promoções (Total)
                </h3>
                <div class="mx-auto flex max-w-4xl flex-wrap items-end justify-center gap-6 px-2 sm:gap-10">
                  @for (row of detailInsigniaMetrics(); track row.label) {
                    <div class="group flex w-20 flex-col items-center sm:w-24">
                      <div class="flex h-52 w-full items-end justify-center border-b border-gray-200 pb-1">
                        @if (row.total; as val) {
                          <div
                            class="flex w-full max-w-[76px] items-center justify-center rounded-t-lg shadow-md transition-all group-hover:brightness-105"
                            [style.height.%]="verticalBarHeight(val)"
                            [style.background]="insigniaBarGradient(row.label)"
                            [style.color]="row.label === 'LIDL' ? '#1f2937' : '#ffffff'"
                            [title]="row.label + ': ' + val.toFixed(1)"
                          >
                            <span class="text-base font-extrabold">
                              {{ val.toFixed(0) }}
                            </span>
                          </div>
                        } @else {
                          <div
                            class="flex h-10 w-full max-w-[76px] items-center justify-center rounded-t-lg bg-gray-100 text-xs font-semibold text-gray-400"
                          >
                            —
                          </div>
                        }
                      </div>
                      <div class="mt-3 flex h-11 items-center justify-center">
                        <img
                          [src]="insigniaLogo(row.label)"
                          [alt]="row.label"
                          class="max-h-10 max-w-[64px] object-contain"
                        />
                      </div>
                    </div>
                  }
                </div>
              </div>

              <!-- 2 Gráficos lado a lado: MDD e MDF -->
              <div class="grid grid-cols-1 gap-5 xl:grid-cols-2">
                @for (
                  chart of [
                    { title: 'Índice c/ Promoções MDD', field: 'mdd' },
                    { title: 'Índice c/ Promoções MDF', field: 'mdf' }
                  ];
                  track chart.field
                ) {
                  <div class="rounded-xl border border-gray-200 bg-white px-5 py-5 shadow-sm">
                    <h3 class="mb-4 text-center text-sm font-bold text-gray-800">
                      {{ chart.title }}
                    </h3>
                    <div class="flex flex-nowrap items-end justify-center gap-2 sm:gap-3">
                      @for (row of detailInsigniaMetrics(); track row.label) {
                        <div class="group flex min-w-0 flex-1 max-w-[56px] flex-col items-center">
                          <div class="flex h-44 w-full items-end justify-center border-b border-gray-200 pb-1">
                            @if (metricVal(row, chart.field); as val) {
                              <div
                                class="flex w-full max-w-[54px] items-center justify-center rounded-t-md shadow-sm transition-all group-hover:brightness-105"
                                [style.height.%]="verticalBarHeight(val)"
                                [style.background]="insigniaBarGradient(row.label)"
                                [style.color]="row.label === 'LIDL' ? '#1f2937' : '#ffffff'"
                                [title]="row.label + ': ' + val.toFixed(1)"
                              >
                                <span class="text-xs font-extrabold sm:text-sm">
                                  {{ val.toFixed(0) }}
                                </span>
                              </div>
                            } @else {
                              <div
                                class="flex h-9 w-full max-w-[54px] items-center justify-center rounded-t-md bg-gray-100 text-[11px] font-semibold text-gray-400"
                              >
                                —
                              </div>
                            }
                          </div>
                          <div class="mt-2.5 flex h-9 items-center justify-center">
                            <img
                              [src]="insigniaLogo(row.label)"
                              [alt]="row.label"
                              class="max-h-8 max-w-[46px] object-contain"
                            />
                          </div>
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>
        }

        <!-- TAB 5: PVP POR ARTIGO (MATRIZ) -->
        @if (activeTab() === 'PVP') {
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
            <div class="flex flex-wrap items-center gap-3">
              <span class="inline-flex items-center gap-1">
                <img src="https://cdn-icons-png.flaticon.com/512/726/726476.png" alt="Promo" class="h-3.5 w-3.5" />
                <span>Em Promoção</span>
              </span>
              <span class="underline decoration-amber-800 decoration-2 font-semibold">
                Preço Convertido
              </span>
              <span class="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                ⚠️ 7–8 semanas consecutivas em HIGH
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="filterOnlyPromo.set(!filterOnlyPromo())"
                class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-sm transition"
                [class]="
                  filterOnlyPromo()
                    ? 'border-amber-500 bg-amber-500 text-white hover:bg-amber-600'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-amber-400 hover:bg-amber-50/60'
                "
              >
                <img src="https://cdn-icons-png.flaticon.com/512/726/726476.png" alt="Promo" class="h-3.5 w-3.5" />
                <span>Promoção</span>
              </button>
              <button
                type="button"
                (click)="filterOnlyConv.set(!filterOnlyConv())"
                class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-sm transition"
                [class]="
                  filterOnlyConv()
                    ? 'border-amber-800 bg-amber-800 text-white hover:bg-amber-900'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-amber-700 hover:bg-amber-50/60'
                "
              >
                <span class="underline decoration-2" [class]="filterOnlyConv() ? 'decoration-white' : 'decoration-amber-800'">
                  Convertido
                </span>
              </button>
              <button
                type="button"
                (click)="showDesc.set(!showDesc())"
                class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-sm transition"
                [class]="
                  showDesc()
                    ? 'border-primary-600 bg-primary-600 text-white hover:bg-primary-700'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-primary-400 hover:bg-primary-50/60'
                "
              >
                <span
                  class="h-2 w-2 rounded-full"
                  [class]="showDesc() ? 'bg-white' : 'bg-gray-400'"
                ></span>
                <span>{{ showDesc() ? 'Ocultar Descrições' : 'Mostrar Descrições' }}</span>
              </button>
              <button
                type="button"
                (click)="showHist.set(!showHist())"
                class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-sm transition"
                [class]="
                  showHist()
                    ? 'border-primary-600 bg-primary-600 text-white hover:bg-primary-700'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-primary-400 hover:bg-primary-50/60'
                "
              >
                <span
                  class="h-2 w-2 rounded-full"
                  [class]="showHist() ? 'bg-white' : 'bg-gray-400'"
                ></span>
                <span>{{ showHist() ? 'Ocultar Histórico (7 sem.)' : 'Mostrar Histórico (7 sem.)' }}</span>
              </button>
              <app-button
                [isSecondary]="true"
                [leftIcon]="faDownload"
                label="Exportar Excel"
                (buttonClick)="exportPvpExcel()"
              ></app-button>
            </div>
          </div>
          <div
            class="h-[calc(100vh-385px)] min-h-[240px] overflow-auto rounded-xl border border-gray-200 bg-white shadow-sm"
            (scroll)="onPvpScroll($event)"
          >
            <table class="min-w-full divide-y divide-gray-200 text-xs">
              <thead class="sticky top-0 z-10 bg-primary-600 text-white">
                <tr>
                  <th class="px-3 py-3 text-center align-middle">Código</th>
                  <th class="border-l border-white/15 px-3 py-3 text-center align-middle">Descrição do Artigo</th>
                  <th class="border-l border-white/15 px-2.5 py-3 text-center align-middle">UMV</th>
                  <th class="border-l border-white/15 px-2.5 py-3 text-center align-middle">Marca</th>
                  @if (showHist()) {
                    @for (wk of histWeeks(); track wk) {
                      <th class="border-l border-white/15 bg-emerald-700/80 px-2 py-3 text-center align-middle text-[10px]">
                        PD {{ wk }}
                      </th>
                    }
                  }
                  <th class="border-l border-white/25 px-3 py-2.5 text-center align-middle">
                    <div class="inline-flex items-center justify-center gap-1.5">
                      <span class="inline-flex h-6 items-center justify-center rounded bg-white px-1.5 shadow-sm">
                        <img [src]="insigniaLogo('PD')" alt="PD" class="h-4 max-w-[34px] object-contain" />
                      </span>
                      <span>PD</span>
                    </div>
                  </th>
                  @for (ins of visibleInsignias(); track ins) {
                    @if (showHist()) {
                      @for (wk of histWeeks(); track wk) {
                        <th class="border-l border-white/15 bg-slate-700/80 px-2 py-3 text-center align-middle text-[10px]">
                          {{ ins }} {{ wk }}
                        </th>
                      }
                    }
                    <th class="border-l border-white/25 px-3 py-2.5 text-center align-middle">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="inline-flex h-6 items-center justify-center rounded bg-white px-1.5 shadow-sm">
                          <img [src]="insigniaLogo(ins)" [alt]="ins" class="h-4 max-w-[36px] object-contain" />
                        </span>
                        <span>{{ ins }}</span>
                      </div>
                    </th>
                    <th class="border-l border-white/15 px-2 py-3 text-center align-middle">VAR</th>
                    @if (hasHighCol(ins)) {
                      <th class="border-l border-white/15 px-2 py-3 text-center align-middle">HIGH</th>
                    }
                    @if (showDesc()) {
                      <th class="border-l border-white/15 px-3 py-3 text-center align-middle">Desc. {{ ins }}</th>
                    }
                  }
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (a of filteredArtigos().slice(0, pvpLimit()); track a.chave) {
                  <tr class="hover:bg-primary-50/40">
                    <td class="whitespace-nowrap px-2.5 py-2 font-mono font-semibold">
                      {{ a.codigo }}
                    </td>
                    <td class="max-w-xs truncate px-2.5 py-2 font-medium text-gray-900" [title]="a.descricao">
                      {{ a.descricao }}
                    </td>
                    <td class="whitespace-nowrap px-2 py-2 text-gray-500">
                      {{ a.umv }}
                    </td>
                    <td class="whitespace-nowrap px-2 py-2 text-gray-500">
                      {{ a.tipoMarca }}
                    </td>
                    @if (showHist()) {
                      @for (hp of histValues(a, 'PD'); track $index) {
                        <td class="whitespace-nowrap border-l border-gray-100 bg-emerald-50/50 px-1.5 py-2 text-right text-[11px] text-gray-700">
                          {{ fmtPriceShort(hp) }}
                        </td>
                      }
                    }
                    <td class="min-w-[88px] whitespace-nowrap border-l border-gray-200 px-2.5 py-2 text-right font-bold text-primary-800">
                      <div class="inline-flex items-center justify-end gap-1">
                        <span>{{ fmtPrice(a.pd) }}</span>
                        @if (a.promos?.PD) {
                          <img src="https://cdn-icons-png.flaticon.com/512/726/726476.png" alt="Promo" title="PD em Promoção" class="h-3.5 w-3.5 shrink-0" />
                        }
                      </div>
                    </td>
                    @for (ins of visibleInsignias(); track ins) {
                      @if (showHist()) {
                        @for (hp of histValues(a, ins); track $index) {
                          <td class="whitespace-nowrap border-l border-gray-100 bg-gray-50/70 px-1.5 py-2 text-right text-[11px] text-gray-700">
                            {{ fmtPriceShort(hp) }}
                          </td>
                        }
                      }
                      <td class="min-w-[88px] whitespace-nowrap border-l border-gray-200 px-2.5 py-2 text-right">
                        <div class="inline-flex items-center justify-end gap-1">
                          <span
                            [class]="isConverted(a, ins) ? 'underline decoration-amber-800 decoration-2 font-semibold' : ''"
                            [title]="isConverted(a, ins) ? 'Preço Convertido' : ''"
                          >
                            {{ fmtPrice(a.precos[ins]) }}
                          </span>
                          @if (a.promos?.[ins]) {
                            <img src="https://cdn-icons-png.flaticon.com/512/726/726476.png" alt="Promo" title="Em Promoção" class="h-3.5 w-3.5 shrink-0" />
                          }
                        </div>
                      </td>
                      <td class="whitespace-nowrap px-1.5 py-2 text-right font-semibold" [class]="varColor(a.vars[ins])">
                        {{ fmtVar(a.vars[ins]) }}
                      </td>
                      @if (hasHighCol(ins)) {
                        <td class="whitespace-nowrap px-1.5 py-2 text-center font-semibold text-gray-800">
                          @if (helBadge(a, ins); as txt) {
                            <span>{{ txt }}</span>
                          }
                        </td>
                      }
                      @if (showDesc()) {
                        <td class="min-w-[200px] max-w-[240px] whitespace-normal break-words px-2 py-1.5 text-[11px] leading-snug text-gray-700">
                          {{ a.descs?.[ins] || '—' }}
                        </td>
                      }
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="mt-2 flex items-center justify-between text-xs text-gray-500">
            <span>
              A mostrar {{ Math.min(pvpLimit(), filteredArtigos().length) }} de
              {{ filteredArtigos().length }} artigos (deslize para baixo para ver todos).
            </span>
            @if (pvpLimit() < filteredArtigos().length) {
              <button
                type="button"
                (click)="pvpLimit.set(filteredArtigos().length)"
                class="font-semibold text-primary-600 hover:underline"
              >
                Mostrar todos ({{ filteredArtigos().length }})
              </button>
            }
          </div>
        }

        <!-- TAB 6: LEVANTAMENTO DETALHADO -->
        @if (activeTab() === 'LEVANTAMENTO') {
          <div class="mb-2 flex justify-end gap-2">
            <app-button
              [isSecondary]="true"
              [leftIcon]="faDownload"
              label="Exportar Excel"
              (buttonClick)="exportLevantamentosExcel()"
            ></app-button>
          </div>
          <div
            class="h-[calc(100vh-385px)] min-h-[240px] overflow-auto rounded-xl border border-gray-200 bg-white shadow-sm"
            (scroll)="onLevScroll($event)"
          >
            <table class="min-w-full divide-y divide-gray-200 text-xs">
              <thead class="sticky top-0 z-10 bg-primary-600 text-white">
                <tr>
                  <th class="px-3 py-3 text-center align-middle">Código</th>
                  <th class="border-l border-white/15 px-3 py-3 text-center align-middle">Artigo</th>
                  <th class="border-l border-white/15 px-3 py-3 text-center align-middle">Insígnia</th>
                  <th class="border-l border-white/15 px-3 py-3 text-center align-middle">Loja</th>
                  <th class="border-l border-white/20 bg-emerald-700/90 px-2.5 py-3 text-center align-middle">PVP PD c/ Promo</th>
                  <th class="border-l border-white/15 bg-emerald-700/90 px-2.5 py-3 text-center align-middle">PVP PD Prat.</th>
                  <th class="border-l border-white/20 bg-amber-600/90 px-2.5 py-3 text-center align-middle">PVP Conc. c/ Promo</th>
                  <th class="border-l border-white/15 bg-amber-600/90 px-2.5 py-3 text-center align-middle">PVP Conc. Conv. Promo</th>
                  <th class="border-l border-white/20 bg-blue-700/90 px-2.5 py-3 text-center align-middle">PVP Conc. Prat.</th>
                  <th class="border-l border-white/15 bg-blue-700/90 px-2.5 py-3 text-center align-middle">PVP Conc. Conv.</th>
                  <th class="border-l border-white/20 px-3 py-3 text-center align-middle">Artigo Concorrente</th>
                  <th class="border-l border-white/15 px-2.5 py-3 text-center align-middle">Promoção</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (
                  l of filteredLevantamentos().slice(0, levLimit());
                  track $index
                ) {
                  <tr class="hover:bg-primary-50/40">
                    <td class="whitespace-nowrap px-2.5 py-2 font-mono">
                      {{ l.codigo }}
                    </td>
                    <td class="max-w-xs truncate px-2.5 py-2 font-medium text-gray-900" [title]="l.descricao">
                      {{ l.descricao }}
                    </td>
                    <td class="whitespace-nowrap px-2.5 py-2 font-semibold">
                      <div class="flex items-center gap-1.5">
                        <img
                          [src]="insigniaLogo(l.insignia)"
                          [alt]="l.insignia"
                          class="h-4 w-4 rounded-sm bg-white object-contain"
                        />
                        <span>{{ l.insignia }}</span>
                      </div>
                    </td>
                    <td class="whitespace-nowrap px-2.5 py-2 text-gray-600">
                      {{ l.loja }}
                    </td>
                    <td class="whitespace-nowrap px-2 py-2 text-right font-semibold text-primary-800">
                      {{ fmtPrice(l.pvpPdPromo ?? null) }}
                    </td>
                    <td class="whitespace-nowrap px-2 py-2 text-right text-gray-600">
                      {{ fmtPrice(l.pvpPdPrat ?? null) }}
                    </td>
                    <td class="whitespace-nowrap px-2 py-2 text-right text-emerald-700">
                      {{ fmtPrice(l.pvpPromo) }}
                    </td>
                    <td class="whitespace-nowrap px-2 py-2 text-right font-semibold text-emerald-800">
                      {{ fmtPrice(l.pvpConvPromo) }}
                    </td>
                    <td class="whitespace-nowrap px-2 py-2 text-right">
                      {{ fmtPrice(l.pvpPrateleira) }}
                    </td>
                    <td class="whitespace-nowrap px-2 py-2 text-right font-bold">
                      {{ fmtPrice(l.pvpConvertido) }}
                    </td>
                    <td class="max-w-xs truncate px-2.5 py-2 text-gray-600" [title]="l.descConcorrente">
                      {{ l.descConcorrente }}
                    </td>
                    <td class="whitespace-nowrap px-2 py-2 text-center">
                      @if (l.promoConc) {
                        <span class="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          Promoção
                        </span>
                      } @else {
                        <span class="text-gray-300">—</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="mt-2 flex items-center justify-between text-xs text-gray-500">
            <span>
              A mostrar {{ Math.min(levLimit(), filteredLevantamentos().length) }} de
              {{ filteredLevantamentos().length }} recolhas (deslize para baixo para ver todas).
            </span>
            @if (levLimit() < filteredLevantamentos().length) {
              <button
                type="button"
                (click)="levLimit.set(filteredLevantamentos().length)"
                class="font-semibold text-primary-600 hover:underline"
              >
                Mostrar todas ({{ filteredLevantamentos().length }})
              </button>
            }
          </div>
        }
      }
    </div>
    }
  `,
})
export class RelatorioWebComponent {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);
  private authService = inject(AuthService);
  private initialLoaded = false;
  private requestedSemana: string | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('token');
      if (urlToken) {
        sessionStorage.setItem('report_sso_token', urlToken);
        params.delete('token');
        const cleanQuery = params.toString();
        const cleanUrl =
          window.location.pathname + (cleanQuery ? '?' + cleanQuery : '');
        window.history.replaceState({}, '', cleanUrl);
      }
      this.requestedSemana = params.get('semana');
    }

    effect(() => {
      const hasSso =
        typeof sessionStorage !== 'undefined' &&
        !!sessionStorage.getItem('report_sso_token');
      if ((this.authService.isLoggedIn || hasSso) && !this.initialLoaded) {
        this.initialLoaded = true;
        this.loadSemanas();
      }
    });
  }

  protected semanasList = signal<RelatorioSemanaItem[]>([]);
  protected isLoadingSemanas = signal<boolean>(false);
  protected selectedReportKey = signal<string | null>(null);

  protected async loadSemanas(): Promise<void> {
    this.isLoadingSemanas.set(true);
    this.errorMsg.set(null);
    try {
      const apiUrl = this.appConfig.appConfiguration?.apiUrl ?? '';
      const res = await firstValueFrom(
        this.http.get<{ items: RelatorioSemanaItem[] }>(
          `${apiUrl}/backoffice/relatorio-web/semanas`,
        ),
      );
      const items = res.items || [];
      this.semanasList.set(items);
      if (this.requestedSemana && !this.selectedReportKey()) {
        const req = this.requestedSemana.replace(/\D/g, '');
        const reqShort = req.length >= 2 ? req.slice(-2) : req;
        const match = items.find(
          (i) =>
            String(i.semanaNum) === req ||
            String(i.semanaNum) === String(Number(reqShort)) ||
            i.semanaLabel.includes(reqShort),
        );
        if (match) {
          this.openSemana(match);
        }
      }
    } catch (err: any) {
      this.errorMsg.set(
        err?.error?.error ||
          err?.message ||
          'Não foi possível carregar a lista de semanas.',
      );
    } finally {
      this.isLoadingSemanas.set(false);
    }
  }

  protected openSemana(item: RelatorioSemanaItem): void {
    this.selectedReportKey.set(item.key);
    this.pvpLimit.set(120);
    this.levLimit.set(120);
    this.load(false, item.key);
  }

  protected backToSemanas(): void {
    this.selectedReportKey.set(null);
  }

  protected faRotate = faRotate;
  protected faDownload = faDownload;
  protected faChartColumn = faChartColumn;

  protected readonly insignias: InsigniaKey[] = [
    'CNT',
    'LIDL',
    'MCD',
    'AUCHAN',
    'ITM',
    'ALDI',
  ];

  private readonly logoMap: Record<string, string> = {
    PD: 'https://levelsource.pt/logos_insignias/pingo_doce.png',
    CNT: 'https://levelsource.pt/logos_insignias/continente.png',
    LIDL: 'https://levelsource.pt/logos_insignias/lidl.png',
    MCD: 'https://levelsource.pt/logos_insignias/mercadona.png',
    AUCHAN: 'https://levelsource.pt/logos_insignias/auchan.png',
    ITM: 'https://levelsource.pt/logos_insignias/intermarche.png',
    ALDI: 'https://levelsource.pt/logos_insignias/aldi.png',
  };

  private readonly insigniaOrder: Record<string, number> = {
    PD: 1,
    CNT: 2,
    LIDL: 3,
    MCD: 4,
    AUCHAN: 5,
    ITM: 6,
    ALDI: 7,
  };

  protected insigniaLogo(ins: string): string {
    return this.logoMap[(ins || '').toUpperCase()] || this.logoMap['PD'];
  }

  protected readonly tabs: { id: ReportTab; label: string }[] = [
    { id: 'RESUMO', label: 'RESUMO' },
    { id: 'AREA', label: 'DETALHE POR ÁREA' },
    { id: 'DIRETOR', label: 'DETALHE POR DIRETOR' },
    { id: 'GESTOR', label: 'DETALHE POR GESTOR' },
    { id: 'PVP', label: 'PVP POR ARTIGO' },
    { id: 'LEVANTAMENTO', label: 'LEVANTAMENTO DETALHADO' },
  ];

  protected Math = Math;
  protected pvpLimit = signal<number>(120);
  protected levLimit = signal<number>(120);

  protected onPvpScroll(ev: Event): void {
    const el = ev.target as HTMLElement;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 250) {
      const total = this.filteredArtigos().length;
      if (this.pvpLimit() < total) {
        this.pvpLimit.set(Math.min(total, this.pvpLimit() + 150));
      }
    }
  }

  protected onLevScroll(ev: Event): void {
    const el = ev.target as HTMLElement;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 250) {
      const total = this.filteredLevantamentos().length;
      if (this.levLimit() < total) {
        this.levLimit.set(Math.min(total, this.levLimit() + 200));
      }
    }
  }

  protected activeTab = signal<ReportTab>('RESUMO');
  protected selectedInsignias = signal<Set<InsigniaKey>>(new Set());
  protected showDesc = signal<boolean>(false);
  protected showHist = signal<boolean>(false);
  protected showPctResumo = signal<boolean>(true);

  protected isInsigniaSelected(ins: InsigniaKey): boolean {
    return this.selectedInsignias().has(ins);
  }

  protected toggleInsignia(ins: InsigniaKey): void {
    const next = new Set(this.selectedInsignias());
    if (next.has(ins)) next.delete(ins);
    else next.add(ins);
    if (next.size === this.insignias.length) next.clear();
    this.selectedInsignias.set(next);
  }

  protected clearInsignias(): void {
    this.selectedInsignias.set(new Set());
  }

  protected fmtHelCount(val: number, total: number): string {
    if (!this.showPctResumo()) return String(val);
    if (!total) return '0%';
    return `${Math.round((val / total) * 100)}%`;
  }

  protected histWeeks = computed<string[]>(() => {
    const raw = (this.semana() || '').replace(/\D/g, '');
    const cur = raw.length >= 2 ? parseInt(raw.slice(-2), 10) : 48;
    const base = isNaN(cur) ? 48 : cur;
    return [7, 6, 5, 4, 3, 2, 1].map((d) => `S${base - d}`);
  });

  protected histValues(a: ArtigoWeb, ins: 'PD' | InsigniaKey): (number | null)[] {
    const arr = a.historico?.[ins];
    return arr && arr.length === 7 ? arr : [null, null, null, null, null, null, null];
  }

  protected fmtPriceShort(v: number | null): string {
    return v == null ? '' : `${v.toFixed(2)}€`;
  }

  protected insigniaLabel = computed(() => {
    const s = this.selectedInsignias();
    if (s.size === 0) return 'Todas as Insígnias';
    return this.insignias.filter((i) => s.has(i)).join(', ');
  });

  protected activeVarInsignia = computed<InsigniaKey>(() => {
    const vis = this.visibleInsignias();
    return vis[0] ?? 'CNT';
  });

  protected filterDiretor = signal<string>('');
  protected filterGestor = signal<string>('');
  protected filterArea = signal<string>('');
  protected filterMarca = signal<string>('');
  protected filterUmv = signal<string>('');
  protected filterPosicao = signal<string>('');
  protected filterOnlyPromo = signal<boolean>(false);
  protected filterOnlyConv = signal<boolean>(false);
  protected searchText = signal<string>('');

  protected isLoading = signal<boolean>(false);
  protected errorMsg = signal<string | null>(null);
  protected semana = signal<string>('');
  protected totalArtigos = signal<number>(0);
  protected totalLevantamentos = signal<number>(0);
  protected artigos = signal<ArtigoWeb[]>([]);
  protected levantamentos = signal<LevantamentoWeb[]>([]);

  protected diretorOptions = computed(() =>
    Array.from(new Set(this.artigos().map((a) => a.diretor).filter(Boolean))).sort(),
  );
  protected gestorOptions = computed(() =>
    Array.from(new Set(this.artigos().map((a) => a.gestor).filter(Boolean))).sort(),
  );
  protected areaOptions = computed(() =>
    Array.from(new Set(this.artigos().map((a) => a.area).filter(Boolean))).sort(),
  );
  protected umvOptions = computed(() =>
    Array.from(new Set(this.artigos().map((a) => a.umv).filter(Boolean))).sort(),
  );

  protected visibleInsignias = computed<InsigniaKey[]>(() => {
    const s = this.selectedInsignias();
    return s.size === 0 ? this.insignias : this.insignias.filter((i) => s.has(i));
  });

  private pesoByChave = computed(() => {
    const m = new Map<string, number>();
    for (const a of this.artigos()) {
      m.set(a.chave, a.peso ?? 0);
    }
    return m;
  });

  protected filteredArtigos = computed(() => {
    const dir = this.filterDiretor();
    const ges = this.filterGestor();
    const area = this.filterArea();
    const selAreas = this.selectedAreas();
    const selDirs = this.selectedDiretores();
    const selGess = this.selectedGestores();
    const marca = this.filterMarca();
    const umv = this.filterUmv();
    const pos = this.filterPosicao();
    const onlyPromo = this.filterOnlyPromo();
    const onlyConv = this.filterOnlyConv();
    const q = this.searchText().trim().toLowerCase();
    const ins = this.activeVarInsignia();
    const visible = this.visibleInsignias();

    return this.artigos()
      .filter((a) => {
        if (dir && a.diretor !== dir) return false;
        if (ges && a.gestor !== ges) return false;
        if (area && a.area !== area) return false;
        if (selAreas !== null && !selAreas.has(a.area)) return false;
        if (selDirs !== null && !selDirs.has(a.diretor)) return false;
        if (selGess !== null && !selGess.has(a.gestor)) return false;
        if (marca && !a.tipoMarca.toUpperCase().includes(marca)) return false;
        if (umv && a.umv !== umv) return false;
        if (onlyPromo) {
          const hasPromo =
            Boolean(a.promos?.PD) || visible.some((k) => Boolean(a.promos?.[k]));
          if (!hasPromo) return false;
        }
        if (onlyConv) {
          const hasConv = visible.some((k) => Boolean(a.convertido?.[k]));
          if (!hasConv) return false;
        }
        if (q && !a.codigo.toLowerCase().includes(q) && !a.descricao.toLowerCase().includes(q)) {
          return false;
        }
        if (pos) {
          const v = a.vars[ins];
          if (v == null) return false;
          if (pos === 'HIGH' && !(v > 0.0001)) return false;
          if (pos === 'LOW' && !(v < -0.0001)) return false;
          if (pos === 'EQUAL' && Math.abs(v) > 0.0001) return false;
        }
        return true;
      })
      .sort((a, b) => (b.peso ?? 0) - (a.peso ?? 0));
  });

  protected filteredLevantamentos = computed(() => {
    const dir = this.filterDiretor();
    const ges = this.filterGestor();
    const area = this.filterArea();
    const selAreas = this.selectedAreas();
    const selDirs = this.selectedDiretores();
    const selGess = this.selectedGestores();
    const marca = this.filterMarca();
    const umv = this.filterUmv();
    const q = this.searchText().trim().toLowerCase();
    const selIns = this.selectedInsignias();
    const pesoMap = this.pesoByChave();

    return this.levantamentos()
      .filter((l) => {
        if (selIns.size > 0 && !selIns.has(l.insignia as InsigniaKey)) return false;
        if (dir && l.diretor !== dir) return false;
        if (ges && l.gestor !== ges) return false;
        if (area && l.area !== area) return false;
        if (selAreas !== null && !selAreas.has(l.area)) return false;
        if (selDirs !== null && !selDirs.has(l.diretor)) return false;
        if (selGess !== null && !selGess.has(l.gestor)) return false;
        if (marca && !l.tipoMarca.toUpperCase().includes(marca)) return false;
        if (umv && l.umv !== umv) return false;
        if (q && !l.codigo.toLowerCase().includes(q) && !l.descricao.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        // 1. Artigos ordenados por PESO descendente (Rank_Peso)
        const pa = pesoMap.get(a.chave) ?? 0;
        const pb = pesoMap.get(b.chave) ?? 0;
        if (pa !== pb) return pb - pa;
        // 2. Manter o mesmo artigo agrupado
        if (a.chave !== b.chave) return a.chave.localeCompare(b.chave);
        // 3. Dentro de cada artigo, marcas seguidas pela Ordem_Insignias (PD, CNT, LIDL, MCD, AUCHAN, ITM, ALDI)
        const oa = this.insigniaOrder[a.insignia] ?? 99;
        const ob = this.insigniaOrder[b.insignia] ?? 99;
        return oa - ob;
      });
  });

  protected resumoKpi = computed(() =>
    this.computeGroupMetric('Total', this.filteredArtigos(), this.visibleInsignias()),
  );

  protected byInsignia = computed(() =>
    this.visibleInsignias().map((ins) =>
      this.computeGroupMetric(ins, this.filteredArtigos(), [ins]),
    ),
  );

  protected byArea = computed(() =>
    this.groupBy(this.filteredArtigos(), (a) => a.area || 'Sem Área', this.visibleInsignias()),
  );

  protected byDiretor = computed(() =>
    this.groupBy(this.filteredArtigos(), (a) => a.diretor || 'Sem Diretor', this.visibleInsignias())
      .sort((a, b) => a.label.localeCompare(b.label, 'pt')),
  );

  protected byGestor = computed(() =>
    this.groupBy(this.filteredArtigos(), (a) => a.gestor || 'Sem Gestor', this.visibleInsignias())
      .sort((a, b) => a.label.localeCompare(b.label, 'pt')),
  );

  // null = todas selecionadas; Set vazio = seleção limpa (0 selecionadas)
  protected selectedAreas = signal<Set<string> | null>(null);
  protected selectedDiretores = signal<Set<string> | null>(null);
  protected selectedGestores = signal<Set<string> | null>(null);

  protected detailSelectorTitle = computed(() => {
    const t = this.activeTab();
    if (t === 'AREA') return 'Estrutura Mercadológica';
    if (t === 'DIRETOR') return 'Diretores';
    return 'Gestores de Categoria';
  });

  protected detailOptions = computed<string[]>(() => {
    const t = this.activeTab();
    if (t === 'AREA') return this.areaOptions();
    if (t === 'DIRETOR') return this.diretorOptions();
    return this.gestorOptions();
  });

  private activeDetailSet(): Set<string> | null {
    const t = this.activeTab();
    if (t === 'AREA') return this.selectedAreas();
    if (t === 'DIRETOR') return this.selectedDiretores();
    return this.selectedGestores();
  }

  private setActiveDetailSet(val: Set<string> | null): void {
    const t = this.activeTab();
    if (t === 'AREA') this.selectedAreas.set(val);
    else if (t === 'DIRETOR') this.selectedDiretores.set(val);
    else this.selectedGestores.set(val);
  }

  protected isAllDetailSelected = computed(() => this.activeDetailSet() === null);

  protected selectedDetailCount = computed(() => {
    const s = this.activeDetailSet();
    return s === null ? this.detailOptions().length : s.size;
  });

  protected isDetailSelected(opt: string): boolean {
    const s = this.activeDetailSet();
    return s === null || s.has(opt);
  }

  protected selectAllDetail(): void {
    this.setActiveDetailSet(null);
  }

  protected clearDetailSelection(): void {
    this.setActiveDetailSet(new Set<string>());
  }

  protected toggleDetailItem(opt: string): void {
    const cur = this.activeDetailSet();
    const all = this.detailOptions();
    const next = cur === null ? new Set(all) : new Set(cur);
    if (next.has(opt)) next.delete(opt);
    else next.add(opt);
    this.setActiveDetailSet(next.size === all.length ? null : next);
  }

  protected detailInsigniaMetrics = computed<GroupMetric[]>(() => {
    const base = this.filteredArtigos();
    return this.visibleInsignias().map((ins) => this.computeGroupMetric(ins, base, [ins]));
  });

  protected verticalBarHeight(val: number): number {
    // Escala visual 70..130 para destacar diferenças entre insígnias como no Power BI
    const clamped = Math.max(75, Math.min(125, val));
    return Math.round(((clamped - 70) / 55) * 85 + 15);
  }

  protected insigniaBarGradient(ins: string): string {
    switch ((ins || '').toUpperCase()) {
      case 'CNT':
        return 'linear-gradient(180deg, #f87171 0%, #dc2626 100%)';
      case 'LIDL':
        return 'linear-gradient(180deg, #fde047 0%, #ca8a04 100%)';
      case 'MCD':
        return 'linear-gradient(180deg, #22c55e 0%, #14532d 100%)';
      case 'AUCHAN':
        return 'linear-gradient(180deg, #fb923c 0%, #ea580c 100%)';
      case 'ITM':
        return 'linear-gradient(180deg, #a855f7 0%, #7e22ce 100%)';
      case 'ALDI':
        return 'linear-gradient(180deg, #60a5fa 0%, #1d4ed8 100%)';
      default:
        return 'linear-gradient(180deg, #84cc16 0%, #4d7c0f 100%)';
    }
  }

  protected activeGroupRows = computed(() => {
    const tab = this.activeTab();
    if (tab === 'AREA') return this.byArea();
    if (tab === 'DIRETOR') return this.byDiretor();
    return this.byGestor();
  });

  protected async load(forceRefresh: boolean, keyOverride?: string): Promise<void> {
    this.isLoading.set(true);
    this.errorMsg.set(null);
    try {
      const apiUrl = this.appConfig.appConfiguration?.apiUrl ?? '';
      const key = keyOverride ?? this.selectedReportKey();
      const keyParam = key ? `&key=${encodeURIComponent(key)}` : '';
      const res = await firstValueFrom(
        this.http.get<RelatorioWebResponse>(
          `${apiUrl}/backoffice/relatorio-web/dados?refresh=${forceRefresh}${keyParam}`,
        ),
      );
      this.semana.set(res.semana || '');
      this.totalArtigos.set(res.totalArtigos || 0);
      this.totalLevantamentos.set(res.totalLevantamentos || 0);
      this.artigos.set(res.artigos || []);
      this.levantamentos.set(res.levantamentos || []);
    } catch (err: any) {
      this.errorMsg.set(
        err?.error?.error ||
          err?.message ||
          'Não foi possível carregar o relatório web.',
      );
    } finally {
      this.isLoading.set(false);
    }
  }

  private groupBy(
    list: ArtigoWeb[],
    keyFn: (a: ArtigoWeb) => string,
    targets: InsigniaKey[],
  ): GroupMetric[] {
    const map = new Map<string, ArtigoWeb[]>();
    for (const a of list) {
      const k = keyFn(a);
      const arr = map.get(k);
      if (arr) arr.push(a);
      else map.set(k, [a]);
    }
    return Array.from(map.entries())
      .map(([k, rows]) => this.computeGroupMetric(k, rows, targets))
      .filter((m) => m.count > 0)
      .sort((a, b) => (b.total ?? 0) - (a.total ?? 0));
  }

  private computeGroupMetric(
    label: string,
    list: ArtigoWeb[],
    targets: InsigniaKey[],
  ): GroupMetric {
    let numTotal = 0,
      denTotal = 0;
    let numMdd = 0,
      denMdd = 0;
    let numMdf = 0,
      denMdf = 0;
    let numPerec = 0,
      denPerec = 0;
    let count = 0,
      highs = 0,
      equals = 0,
      lows = 0;

    for (const a of list) {
      const pd = a.pd;
      const areaU = (a.area || '').trim().toUpperCase();
      const isPerec = areaU === 'PERECIVEIS ESPECIALIZADOS' || areaU === 'PERECÍVEIS ESPECIALIZADOS';

      for (const ins of targets) {
        const c = a.precos[ins];
        const idxArr = a.idx?.[ins];
        if (idxArr && idxArr.length === 6) {
          numTotal += idxArr[0];
          denTotal += idxArr[1];
          numMdd += idxArr[2];
          denMdd += idxArr[3];
          numMdf += idxArr[4];
          denMdf += idxArr[5];
          if (isPerec) {
            numPerec += idxArr[0];
            denPerec += idxArr[1];
          }
        }
        if (pd != null && pd > 0 && c != null && c > 0) {
          count++;
          const v = a.vars[ins];
          if (v != null) {
            if (v > 0.0001) highs++;
            else if (v < -0.0001) lows++;
            else equals++;
          }
        }
      }
    }

    return {
      label,
      total: denTotal > 0 ? numTotal / denTotal : null,
      mdd: denMdd > 0 ? numMdd / denMdd : null,
      mdf: denMdf > 0 ? numMdf / denMdf : null,
      pereciveis: denPerec > 0 ? numPerec / denPerec : null,
      count,
      highs,
      equals,
      lows,
    };
  }

  protected metricVal(row: GroupMetric, field: string): number | null {
    if (field === 'mdd') return row.mdd;
    if (field === 'mdf') return row.mdf;
    return row.total;
  }

  protected barWidth(val: number): number {
    return Math.max(4, Math.min(100, (val / 150) * 100));
  }

  protected isConverted(a: ArtigoWeb, ins: InsigniaKey): boolean {
    return Boolean(a.convertido?.[ins]);
  }

  protected hasHighCol(ins: InsigniaKey): boolean {
    return ins === 'CNT' || ins === 'LIDL' || ins === 'MCD';
  }

  protected helBadge(a: ArtigoWeb, ins: InsigniaKey): string | null {
    if (ins !== 'CNT' && ins !== 'LIDL' && ins !== 'MCD') return null;
    const sem = a.semanasHel?.[ins];
    if (!sem || sem <= 0) return null;
    const warn = sem >= 7 && sem <= 8 ? ' ⚠️' : '';
    return `${sem}${warn}`;
  }

  protected fmtIndex(v: number | null): string {
    return v == null ? '—' : `${v.toFixed(1)}`;
  }

  protected fmtPrice(v: number | null): string {
    return v == null ? '—' : `${v.toFixed(2)} €`;
  }

  protected fmtVar(v: number | null): string {
    if (v == null) return '—';
    return `${v > 0 ? '+' : ''}${v.toFixed(2)} €`;
  }

  protected indexColor(v: number | null): string {
    if (v == null) return 'text-gray-400';
    if (v > 100.5) return 'text-red-600';
    if (v < 99.5) return 'text-emerald-600';
    return 'text-gray-800';
  }

  protected varColor(v: number | null): string {
    if (v == null) return 'text-gray-400';
    if (v > 0.0001) return 'text-red-600';
    if (v < -0.0001) return 'text-emerald-600';
    return 'text-gray-600';
  }

  protected exportPvpExcel(): void {
    const rows = this.filteredArtigos();
    const showHist = this.showHist();
    const showDesc = this.showDesc();
    const wks = this.histWeeks();
    const visible = this.visibleInsignias();

    const insStyle: Record<
      'PD' | InsigniaKey,
      { hdrBg: string; hdrFg: string; border: string; tint: string; hasHigh: boolean }
    > = {
      PD: { hdrBg: '#99cc00', hdrFg: '#000000', border: '#d1d5db', tint: '#ffffff', hasHigh: false },
      CNT: { hdrBg: '#ff0000', hdrFg: '#ffffff', border: '#fca5a5', tint: '#fee2e2', hasHigh: true },
      LIDL: { hdrBg: '#e5b804', hdrFg: '#000000', border: '#fde68a', tint: '#fef9c3', hasHigh: true },
      MCD: { hdrBg: '#003366', hdrFg: '#ffffff', border: '#6ee7b7', tint: '#d1fae5', hasHigh: true },
      AUCHAN: { hdrBg: '#ff6600', hdrFg: '#000000', border: '#fdba74', tint: '#ffedd5', hasHigh: false },
      ITM: { hdrBg: '#8107aa', hdrFg: '#ffffff', border: '#c4b5fd', tint: '#ede9fe', hasHigh: false },
      ALDI: { hdrBg: '#003366', hdrFg: '#ffffff', border: '#93c5fd', tint: '#dbeafe', hasHigh: false },
    };

    const esc = (v: any) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const fmtEur = (v: number | null | undefined) =>
      v == null ? '' : `${v.toFixed(2).replace('.', ',')}€`;

    const th = (txt: string, bg: string, fg: string, bc: string) =>
      `<th style="font-family:Arial;font-size:11px;padding:4px 6px;border:1px solid ${bc};background:${bg};color:${fg};font-weight:700;white-space:nowrap;">${esc(txt)}</th>`;
    const td = (val: string, bg: string, extra = '', bc = '#d1d5db') =>
      `<td style="font-family:Arial;font-size:11px;padding:4px 6px;border:1px solid ${bc};background:${bg};${extra}">${val}</td>`;

    const leftMeta = [
      'Gestor de Categoria',
      'Cod. Área',
      'Desc. Área',
      'Cod. Divisão',
      'Desc. Divisão',
      'Desc. Categoria',
      'Desc. Sub-Categoria',
      'Tipo de Marca',
      'Cod.',
      'Artigo',
      'UMV',
    ];
    let hdrHtml = leftMeta.map((h) => th(h, '#003366', '#ffffff', '#00264d')).join('');

    if (showHist) {
      for (const w of wks) {
        hdrHtml += th(`PD ${w}`, insStyle.PD.hdrBg, insStyle.PD.hdrFg, insStyle.PD.border);
      }
    }
    hdrHtml += th('PD', insStyle.PD.hdrBg, insStyle.PD.hdrFg, insStyle.PD.border);

    for (const ins of visible) {
      const st = insStyle[ins];
      if (showHist) {
        for (const w of wks) {
          hdrHtml += th(`${ins} ${w}`, st.hdrBg, st.hdrFg, st.border);
        }
      }
      hdrHtml += th(ins, st.hdrBg, st.hdrFg, st.border);
      hdrHtml += th(`${ins} Conv`, st.hdrBg, st.hdrFg, st.border);
      hdrHtml += th(`${ins} VAR`, st.hdrBg, st.hdrFg, st.border);
      if (st.hasHigh) hdrHtml += th(`${ins} HIGH`, st.hdrBg, st.hdrFg, st.border);
      if (showDesc) hdrHtml += th(`${ins} Desc`, st.hdrBg, st.hdrFg, st.border);
    }

    const bodyHtml = rows
      .map((a) => {
        let cells = '';
        cells += td(esc(a.gestor), '#ffffff', 'white-space:nowrap;');
        cells += td(esc(a.codArea ?? ''), '#ffffff', 'text-align:center;');
        cells += td(esc(a.area), '#ffffff', 'white-space:nowrap;');
        cells += td(esc(a.codDivisao ?? ''), '#ffffff', 'text-align:center;');
        cells += td(esc(a.divisao), '#ffffff', 'white-space:nowrap;');
        cells += td(esc(a.categoria), '#ffffff', 'white-space:nowrap;');
        cells += td(esc(a.subCategoria ?? ''), '#ffffff', 'white-space:nowrap;');
        cells += td(esc(a.tipoMarca), '#ffffff', 'white-space:nowrap;');
        cells += td(esc(a.codigo), '#ffffff', 'text-align:center;');
        cells += td(esc(a.descricao), '#ffffff', 'white-space:nowrap;');
        cells += td(esc(a.umv), '#ffffff', 'text-align:center;font-size:10px;');

        if (showHist) {
          for (const hp of this.histValues(a, 'PD')) {
            cells += td(fmtEur(hp), '#ffffff', 'text-align:center;font-size:10px;', '#d1d5db');
          }
        }
        const pdBg = a.promos?.PD ? '#fde047' : '#ffffff';
        cells += td(fmtEur(a.pd), pdBg, 'text-align:center;font-weight:600;', '#d1d5db');

        for (const ins of visible) {
          const st = insStyle[ins];
          const p = a.precos[ins];
          const conv = this.isConverted(a, ins);
          const promo = Boolean(a.promos?.[ins]);
          const v = a.vars[ins];
          const high =
            ins === 'CNT' || ins === 'LIDL' || ins === 'MCD'
              ? a.semanasHel?.[ins]
              : null;

          if (showHist) {
            for (const hp of this.histValues(a, ins)) {
              cells += td(fmtEur(hp), '#ffffff', 'text-align:center;font-size:10px;', st.border);
            }
          }
          const precoBg = promo ? '#fde047' : '#ffffff';
          const convUnderline = conv
            ? 'text-decoration:underline;text-decoration-color:#92400e;text-decoration-thickness:2px;'
            : '';
          cells += td(
            fmtEur(p),
            precoBg,
            `text-align:center;font-weight:600;${convUnderline}`,
            st.border,
          );
          cells += td(
            conv ? 'Conv' : '',
            conv ? '#fef3c7' : '#ffffff',
            'text-align:center;color:#92400e;font-style:italic;font-size:10px;',
            st.border,
          );
          const hasVar = v != null && Math.abs(v) >= 0.0001;
          const varBg = !hasVar ? '#ffffff' : v! > 0 ? '#fecaca' : '#bbf7d0';
          cells += td(
            !hasVar ? '' : `${v!.toFixed(2).replace('.', ',')}€`,
            varBg,
            'text-align:center;font-weight:600;color:#000000;',
            st.border,
          );
          if (st.hasHigh) {
            cells += td(high ? String(high) : '', '#ffffff', 'text-align:center;', st.border);
          }
          if (showDesc) {
            cells += td(
              esc(a.descs?.[ins] ?? ''),
              '#ffffff',
              'font-size:10px;white-space:nowrap;',
              st.border,
            );
          }
        }
        return `<tr>${cells}</tr>`;
      })
      .join('');

    this.downloadStyledHtmlExcel(
      hdrHtml,
      bodyHtml,
      `pvp_artigos_${this.semana() || 'atual'}.xls`,
    );
  }

  protected exportLevantamentosExcel(): void {
    const rows = this.filteredLevantamentos();
    const hdrTxt = [
      'Código',
      'Artigo',
      'Insígnia',
      'Loja',
      'PVP PD c/ Promo',
      'PVP PD Prateleira',
      'PVP Conc. c/ Promo',
      'PVP Conc. Conv. c/ Promo',
      'PVP Conc. Prateleira',
      'PVP Conc. Convertido',
      'Artigo Concorrente',
      'Promoção',
    ];
    const hdrBg = [
      '#374151',
      '#374151',
      '#374151',
      '#374151',
      '#16a34a',
      '#16a34a',
      '#ca8a04',
      '#ca8a04',
      '#1d4ed8',
      '#1d4ed8',
      '#374151',
      '#374151',
    ];
    const colBg = [
      '',
      '',
      '',
      '',
      '#dcfce7',
      '#dcfce7',
      '#fef9c3',
      '#fef9c3',
      '#dbeafe',
      '#dbeafe',
      '',
      '',
    ];
    const colFg = [
      '',
      '',
      '',
      '',
      '#14532d',
      '#14532d',
      '#713f12',
      '#713f12',
      '#1e3a8a',
      '#1e3a8a',
      '',
      '',
    ];

    const esc = (v: any) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const fmtN = (v: number | null | undefined) =>
      v == null ? '' : v.toFixed(2).replace('.', ',');

    const hdrHtml = hdrTxt
      .map(
        (h, i) =>
          `<th style="font-family:Arial;font-size:10px;font-weight:700;padding:4px 8px;border:1px solid #ccc;background:${hdrBg[i]};color:#fff;white-space:nowrap;">${esc(h)}</th>`,
      )
      .join('');

    const bodyHtml = rows
      .map((r, ri) => {
        const rb = ri % 2 === 0 ? '#ffffff' : '#f9f9f9';
        const vals = [
          r.codigo,
          r.descricao,
          r.insignia,
          r.loja,
          fmtN(r.pvpPdPromo),
          fmtN(r.pvpPdPrat),
          fmtN(r.pvpPromo),
          fmtN(r.pvpConvPromo),
          fmtN(r.pvpPrateleira),
          fmtN(r.pvpConvertido),
          r.descConcorrente,
          r.promoConc ? 'Promoção' : '',
        ];
        const tds = vals
          .map((v, i) => {
            const bg = colBg[i] || rb;
            const fg = colFg[i] || '#111111';
            const al = i >= 4 && i <= 9 ? 'right' : 'left';
            const fw = i >= 4 && i <= 9 ? 'font-weight:600;' : '';
            return `<td style="font-family:Arial;font-size:11px;padding:4px 8px;border:1px solid #e5e7eb;background:${bg};color:${fg};text-align:${al};${fw}white-space:nowrap;">${esc(v)}</td>`;
          })
          .join('');
        return `<tr>${tds}</tr>`;
      })
      .join('');

    this.downloadStyledHtmlExcel(
      hdrHtml,
      bodyHtml,
      `levantamento_${this.semana() || 'atual'}_${this.selectedInsignias().size === 0 ? 'TODAS' : this.visibleInsignias().join('_')}.xls`,
    );
  }

  private downloadStyledHtmlExcel(
    hdrHtml: string,
    bodyHtml: string,
    filename: string,
  ): void {
    const html =
      '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">' +
      '<head><meta charset="utf-8"></head><body>' +
      '<table style="border-collapse:collapse;"><thead><tr>' +
      hdrHtml +
      '</tr></thead><tbody>' +
      bodyHtml +
      '</tbody></table></body></html>';
    const blob = new Blob(['\uFEFF' + html], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
