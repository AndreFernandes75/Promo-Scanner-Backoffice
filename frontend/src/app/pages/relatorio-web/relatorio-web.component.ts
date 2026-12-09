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
  area: string;
  divisao: string;
  categoria: string;
  gestor: string;
  diretor: string;
  peso: number | null;
  pd: number | null;
  precos: Record<InsigniaKey, number | null>;
  promos?: Record<'PD' | InsigniaKey, boolean>;
  convertido?: Record<InsigniaKey, boolean>;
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
    <div class="mx-auto max-w-[1440px] p-5">
      <!-- Cabeçalho -->
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="flex flex-wrap items-center gap-3">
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
          <!-- Seletor de Insígnia principal com opção TODAS + logos oficiais -->
          <div
            class="flex flex-wrap overflow-hidden rounded-lg border border-gray-300 bg-white text-xs font-bold"
          >
            <button
              type="button"
              (click)="selectedInsignia.set('ALL')"
              class="px-3 py-1.5 transition"
              [class]="
                selectedInsignia() === 'ALL'
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              "
            >
              TODAS
            </button>
            @for (ins of insignias; track ins) {
              <button
                type="button"
                (click)="selectedInsignia.set(ins)"
                class="flex items-center gap-1.5 border-l border-gray-200 px-3 py-1.5 transition"
                [class]="
                  selectedInsignia() === ins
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
          <!-- KPIs Principais -->
          <div class="mb-5 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div class="text-xs font-semibold uppercase text-gray-500">
                Índice Total vs {{ selectedInsignia() }}
              </div>
              <div
                class="mt-1 text-3xl font-extrabold"
                [class]="indexColor(resumoKpi().total)"
              >
                {{ fmtIndex(resumoKpi().total) }}
              </div>
              <div class="mt-1 text-xs text-gray-500">
                {{ resumoKpi().count }} artigos comparados
              </div>
            </div>

            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div class="text-xs font-semibold uppercase text-gray-500">
                Marca Própria (MDD)
              </div>
              <div
                class="mt-1 text-3xl font-extrabold"
                [class]="indexColor(resumoKpi().mdd)"
              >
                {{ fmtIndex(resumoKpi().mdd) }}
              </div>
            </div>

            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div class="text-xs font-semibold uppercase text-gray-500">
                Marca Fornecedor (MDF)
              </div>
              <div
                class="mt-1 text-3xl font-extrabold"
                [class]="indexColor(resumoKpi().mdf)"
              >
                {{ fmtIndex(resumoKpi().mdf) }}
              </div>
            </div>

            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div class="text-xs font-semibold uppercase text-gray-500">
                Posicionamento ({{ selectedInsignia() }})
              </div>
              <div class="mt-2 flex items-center gap-3 text-xs font-bold">
                <span class="rounded bg-red-100 px-2 py-1 text-red-700">
                  HIGH: {{ resumoKpi().highs }}
                </span>
                <span class="rounded bg-gray-100 px-2 py-1 text-gray-700">
                  EQ: {{ resumoKpi().equals }}
                </span>
                <span class="rounded bg-emerald-100 px-2 py-1 text-emerald-700">
                  LOW: {{ resumoKpi().lows }}
                </span>
              </div>
              <!-- Barra proporcional -->
              @if (resumoKpi().count > 0) {
                <div
                  class="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-gray-100"
                >
                  <div
                    class="bg-red-500"
                    [style.width.%]="
                      (resumoKpi().highs / resumoKpi().count) * 100
                    "
                  ></div>
                  <div
                    class="bg-gray-400"
                    [style.width.%]="
                      (resumoKpi().equals / resumoKpi().count) * 100
                    "
                  ></div>
                  <div
                    class="bg-emerald-500"
                    [style.width.%]="
                      (resumoKpi().lows / resumoKpi().count) * 100
                    "
                  ></div>
                </div>
              }
            </div>
          </div>

          <!-- Resumo por Insígnia + Diretores + Gestores -->
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <h2 class="mb-3 text-sm font-bold text-gray-800">
                Índice por Insígnia
              </h2>
              <table class="min-w-full divide-y divide-gray-200 text-xs">
                <thead class="bg-primary-500 text-white">
                  <tr>
                    <th class="px-3 py-2 text-left">Insígnia</th>
                    <th class="px-3 py-2 text-right">Total</th>
                    <th class="px-3 py-2 text-right">MDD</th>
                    <th class="px-3 py-2 text-right">MDF</th>
                    <th class="px-3 py-2 text-right">Artigos</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  @for (row of byInsignia(); track row.label) {
                    <tr class="hover:bg-primary-50/40">
                      <td class="px-3 py-2 font-bold">
                        <div class="flex items-center gap-2">
                          <img
                            [src]="insigniaLogo(row.label)"
                            [alt]="row.label"
                            class="h-5 w-5 rounded bg-white object-contain"
                          />
                          <span>{{ row.label }}</span>
                        </div>
                      </td>
                      <td
                        class="px-3 py-2 text-right font-bold"
                        [class]="indexColor(row.total)"
                      >
                        {{ fmtIndex(row.total) }}
                      </td>
                      <td class="px-3 py-2 text-right">
                        {{ fmtIndex(row.mdd) }}
                      </td>
                      <td class="px-3 py-2 text-right">
                        {{ fmtIndex(row.mdf) }}
                      </td>
                      <td class="px-3 py-2 text-right text-gray-500">
                        {{ row.count }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div
              class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <h2 class="mb-3 text-sm font-bold text-gray-800">
                Índice por Diretor ({{ insigniaLabel() }})
              </h2>
              <div class="max-h-80 overflow-y-auto">
                <table class="min-w-full divide-y divide-gray-200 text-xs">
                  <thead class="sticky top-0 bg-primary-500 text-white">
                    <tr>
                      <th class="px-3 py-2 text-left">Diretor</th>
                      <th class="px-3 py-2 text-right">Total</th>
                      <th class="px-3 py-2 text-right">MDD</th>
                      <th class="px-3 py-2 text-right">MDF</th>
                      <th class="px-3 py-2 text-right">HIGH</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-100">
                    @for (row of byDiretor(); track row.label) {
                      <tr class="hover:bg-primary-50/40">
                        <td class="px-3 py-2 font-medium">{{ row.label }}</td>
                        <td
                          class="px-3 py-2 text-right font-bold"
                          [class]="indexColor(row.total)"
                        >
                          {{ fmtIndex(row.total) }}
                        </td>
                        <td class="px-3 py-2 text-right">
                          {{ fmtIndex(row.mdd) }}
                        </td>
                        <td class="px-3 py-2 text-right">
                          {{ fmtIndex(row.mdf) }}
                        </td>
                        <td class="px-3 py-2 text-right text-red-600">
                          {{ row.highs }}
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
              <h2 class="mb-3 text-sm font-bold text-gray-800">
                Índice por Gestor ({{ insigniaLabel() }})
              </h2>
              <div class="max-h-80 overflow-y-auto">
                <table class="min-w-full divide-y divide-gray-200 text-xs">
                  <thead class="sticky top-0 bg-primary-500 text-white">
                    <tr>
                      <th class="px-3 py-2 text-left">Gestor</th>
                      <th class="px-3 py-2 text-right">Total</th>
                      <th class="px-3 py-2 text-right">MDD</th>
                      <th class="px-3 py-2 text-right">MDF</th>
                      <th class="px-3 py-2 text-right">HIGH</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-100">
                    @for (row of byGestor(); track row.label) {
                      <tr class="hover:bg-primary-50/40">
                        <td class="px-3 py-2 font-medium">{{ row.label }}</td>
                        <td
                          class="px-3 py-2 text-right font-bold"
                          [class]="indexColor(row.total)"
                        >
                          {{ fmtIndex(row.total) }}
                        </td>
                        <td class="px-3 py-2 text-right">
                          {{ fmtIndex(row.mdd) }}
                        </td>
                        <td class="px-3 py-2 text-right">
                          {{ fmtIndex(row.mdf) }}
                        </td>
                        <td class="px-3 py-2 text-right text-red-600">
                          {{ row.highs }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        }

        <!-- TABS 2, 3, 4: GRÁFICOS DE HISTOGRAMA (ÁREA / DIRETOR / GESTOR) -->
        @if (
          activeTab() === 'AREA' ||
          activeTab() === 'DIRETOR' ||
          activeTab() === 'GESTOR'
        ) {
          <div class="grid grid-cols-1 gap-5 lg:grid-cols-3">
            @for (
              chart of [
                { title: 'Índice Total (c/ Promoções)', field: 'total' },
                { title: 'Marca Própria (MDD)', field: 'mdd' },
                { title: 'Marca Fornecedor (MDF)', field: 'mdf' }
              ];
              track chart.field
            ) {
              <div
                class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div class="mb-3 flex items-center justify-between">
                  <h2 class="text-sm font-bold text-gray-800">
                    {{ chart.title }}
                  </h2>
                  <span class="text-[11px] font-semibold text-gray-500">
                    {{ insigniaLabel() }} · ref 100
                  </span>
                </div>
                <div class="max-h-[62vh] space-y-2.5 overflow-y-auto pr-1">
                  @for (row of activeGroupRows(); track row.label) {
                    @if (metricVal(row, chart.field); as val) {
                      <div>
                        <div
                          class="mb-0.5 flex items-center justify-between text-xs"
                        >
                          <span
                            class="truncate pr-2 font-medium text-gray-800"
                            [title]="row.label"
                          >
                            {{ row.label }}
                          </span>
                          <span
                            class="whitespace-nowrap font-bold"
                            [class]="indexColor(val)"
                          >
                            {{ val.toFixed(1) }}
                          </span>
                        </div>
                        <div
                          class="relative h-4 w-full overflow-hidden rounded bg-gray-100"
                        >
                          <div
                            class="h-full rounded transition-all"
                            [class]="
                              val > 100.5
                                ? 'bg-red-500'
                                : val < 99.5
                                  ? 'bg-emerald-500'
                                  : 'bg-primary-500'
                            "
                            [style.width.%]="barWidth(val)"
                          ></div>
                          <div
                            class="absolute top-0 bottom-0 w-0.5 bg-gray-800/50"
                            style="left: 66.6%"
                            title="Referência 100"
                          ></div>
                        </div>
                      </div>
                    }
                  }
                </div>
              </div>
            }
          </div>
        }

        <!-- TAB 5: PVP POR ARTIGO (MATRIZ) -->
        @if (activeTab() === 'PVP') {
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
            <div class="flex flex-wrap items-center gap-4">
              <span class="inline-flex items-center gap-1">
                <img src="https://cdn-icons-png.flaticon.com/512/726/726476.png" alt="Promo" class="h-3.5 w-3.5" />
                <span>Em Promoção</span>
              </span>
              <span class="underline decoration-amber-800 decoration-2 font-semibold">
                Preço Convertido
              </span>
              <span class="rounded bg-red-100 px-1.5 py-0.5 font-bold text-red-700">
                H (Ns) = Semanas HIGH
              </span>
            </div>
            <app-button
              [isSecondary]="true"
              [leftIcon]="faDownload"
              label="Exportar Excel"
              (buttonClick)="exportPvpExcel()"
            ></app-button>
          </div>
          <div
            class="max-h-[68vh] overflow-auto rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <table class="min-w-full divide-y divide-gray-200 text-xs">
              <thead class="sticky top-0 z-10 bg-primary-500 text-white">
                <tr>
                  <th class="px-2.5 py-2.5 text-left">Código</th>
                  <th class="px-2.5 py-2.5 text-left">Descrição do Artigo</th>
                  <th class="px-2 py-2.5 text-left">UMV</th>
                  <th class="px-2 py-2.5 text-left">Marca</th>
                  <th class="border-l border-white/20 px-2.5 py-2.5 text-right">
                    <div class="inline-flex items-center gap-1">
                      <img [src]="insigniaLogo('PD')" alt="PD" class="h-4 w-4 rounded-sm bg-white object-contain p-0.5" />
                      <span>PD</span>
                    </div>
                  </th>
                  @for (ins of visibleInsignias(); track ins) {
                    <th class="border-l border-white/25 px-2 py-2.5 text-right">
                      <div class="inline-flex items-center gap-1">
                        <img [src]="insigniaLogo(ins)" [alt]="ins" class="h-4 w-4 rounded-sm bg-white object-contain p-0.5" />
                        <span>{{ ins }}</span>
                      </div>
                    </th>
                    <th class="px-1.5 py-2.5 text-right">VAR</th>
                    <th class="px-1.5 py-2.5 text-center">HIGH</th>
                  }
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (a of filteredArtigos().slice(0, 300); track a.chave) {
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
                    <td class="whitespace-nowrap border-l border-gray-200 px-2.5 py-2 text-right font-bold text-primary-800">
                      <span>{{ fmtPrice(a.pd) }}</span>
                      @if (a.promos?.PD) {
                        <img src="https://cdn-icons-png.flaticon.com/512/726/726476.png" alt="Promo" title="PD em Promoção" class="ml-1 inline-block h-3 w-3 align-middle" />
                      }
                    </td>
                    @for (ins of visibleInsignias(); track ins) {
                      <td class="whitespace-nowrap border-l border-gray-200 px-2 py-2 text-right">
                        <span
                          [class]="isConverted(a, ins) ? 'underline decoration-amber-800 decoration-2 font-semibold' : ''"
                          [title]="isConverted(a, ins) ? 'Preço Convertido' : ''"
                        >
                          {{ fmtPrice(a.precos[ins]) }}
                        </span>
                        @if (a.promos?.[ins]) {
                          <img src="https://cdn-icons-png.flaticon.com/512/726/726476.png" alt="Promo" title="Em Promoção" class="ml-1 inline-block h-3 w-3 align-middle" />
                        }
                      </td>
                      <td class="whitespace-nowrap px-1.5 py-2 text-right font-semibold" [class]="varColor(a.vars[ins])">
                        {{ fmtVar(a.vars[ins]) }}
                      </td>
                      <td class="whitespace-nowrap px-1.5 py-2 text-center">
                        @if (helBadge(a, ins); as b) {
                          <span class="rounded px-1.5 py-0.5 text-[10px] font-bold" [class]="b.cls">
                            {{ b.text }}
                          </span>
                        } @else {
                          <span class="text-gray-300">—</span>
                        }
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (filteredArtigos().length > 300) {
            <p class="mt-2 text-xs text-gray-500">
              A mostrar os primeiros 300 de {{ filteredArtigos().length }}
              artigos filtrados. Use os filtros acima para afinar.
            </p>
          }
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
            class="max-h-[65vh] overflow-auto rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <table class="min-w-full divide-y divide-gray-200 text-xs">
              <thead class="sticky top-0 z-10 bg-primary-500 text-white">
                <tr>
                  <th class="px-2.5 py-2.5 text-left">Código</th>
                  <th class="px-2.5 py-2.5 text-left">Artigo</th>
                  <th class="px-2.5 py-2.5 text-left">Insígnia</th>
                  <th class="px-2.5 py-2.5 text-left">Loja</th>
                  <th class="px-2 py-2.5 text-right">PVP PD c/ Promo</th>
                  <th class="px-2 py-2.5 text-right">PVP PD Prat.</th>
                  <th class="px-2 py-2.5 text-right">PVP Conc. c/ Promo</th>
                  <th class="px-2 py-2.5 text-right">PVP Conc. Conv. Promo</th>
                  <th class="px-2 py-2.5 text-right">PVP Conc. Prat.</th>
                  <th class="px-2 py-2.5 text-right">PVP Conc. Conv.</th>
                  <th class="px-2.5 py-2.5 text-left">Artigo Concorrente</th>
                  <th class="px-2 py-2.5 text-center">Promoção</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (
                  l of filteredLevantamentos().slice(0, 300);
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
        }
      }
    </div>
  `,
})
export class RelatorioWebComponent {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);
  private authService = inject(AuthService);
  private initialLoaded = false;

  constructor() {
    effect(() => {
      if (this.authService.isLoggedIn && !this.initialLoaded) {
        this.initialLoaded = true;
        this.load(false);
      }
    });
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

  protected activeTab = signal<ReportTab>('RESUMO');
  protected selectedInsignia = signal<InsigniaFilter>('ALL');

  protected insigniaLabel = computed(() =>
    this.selectedInsignia() === 'ALL' ? 'Todas as Insígnias' : this.selectedInsignia(),
  );

  protected activeVarInsignia = computed<InsigniaKey>(() => {
    const s = this.selectedInsignia();
    return s === 'ALL' ? 'CNT' : s;
  });

  protected filterDiretor = signal<string>('');
  protected filterGestor = signal<string>('');
  protected filterArea = signal<string>('');
  protected filterMarca = signal<string>('');
  protected filterUmv = signal<string>('');
  protected filterPosicao = signal<string>('');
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
    const s = this.selectedInsignia();
    return s === 'ALL' ? this.insignias : [s];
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
    const marca = this.filterMarca();
    const umv = this.filterUmv();
    const pos = this.filterPosicao();
    const q = this.searchText().trim().toLowerCase();
    const ins = this.activeVarInsignia();

    return this.artigos()
      .filter((a) => {
        if (dir && a.diretor !== dir) return false;
        if (ges && a.gestor !== ges) return false;
        if (area && a.area !== area) return false;
        if (marca && !a.tipoMarca.toUpperCase().includes(marca)) return false;
        if (umv && a.umv !== umv) return false;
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
    const marca = this.filterMarca();
    const umv = this.filterUmv();
    const q = this.searchText().trim().toLowerCase();
    const ins = this.selectedInsignia();
    const pesoMap = this.pesoByChave();

    return this.levantamentos()
      .filter((l) => {
        if (ins !== 'ALL' && l.insignia !== ins) return false;
        if (dir && l.diretor !== dir) return false;
        if (ges && l.gestor !== ges) return false;
        if (area && l.area !== area) return false;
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
    this.computeGroupMetric('Total', this.filteredArtigos(), this.selectedInsignia()),
  );

  protected byInsignia = computed(() =>
    this.insignias.map((ins) =>
      this.computeGroupMetric(ins, this.filteredArtigos(), ins),
    ),
  );

  protected byArea = computed(() =>
    this.groupBy(this.filteredArtigos(), (a) => a.area || 'Sem Área', this.selectedInsignia()),
  );

  protected byDiretor = computed(() =>
    this.groupBy(this.filteredArtigos(), (a) => a.diretor || 'Sem Diretor', this.selectedInsignia()),
  );

  protected byGestor = computed(() =>
    this.groupBy(this.filteredArtigos(), (a) => a.gestor || 'Sem Gestor', this.selectedInsignia()),
  );

  protected activeGroupRows = computed(() => {
    const tab = this.activeTab();
    if (tab === 'AREA') return this.byArea();
    if (tab === 'DIRETOR') return this.byDiretor();
    return this.byGestor();
  });

  protected async load(forceRefresh: boolean): Promise<void> {
    this.isLoading.set(true);
    this.errorMsg.set(null);
    try {
      const apiUrl = this.appConfig.appConfiguration?.apiUrl ?? '';
      const res = await firstValueFrom(
        this.http.get<RelatorioWebResponse>(
          `${apiUrl}/backoffice/relatorio-web/dados?refresh=${forceRefresh}`,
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
    ins: InsigniaFilter,
  ): GroupMetric[] {
    const map = new Map<string, ArtigoWeb[]>();
    for (const a of list) {
      const k = keyFn(a);
      const arr = map.get(k);
      if (arr) arr.push(a);
      else map.set(k, [a]);
    }
    return Array.from(map.entries())
      .map(([k, rows]) => this.computeGroupMetric(k, rows, ins))
      .filter((m) => m.count > 0)
      .sort((a, b) => (b.total ?? 0) - (a.total ?? 0));
  }

  private computeGroupMetric(
    label: string,
    list: ArtigoWeb[],
    insFilter: InsigniaFilter,
  ): GroupMetric {
    const targets: InsigniaKey[] =
      insFilter === 'ALL' ? this.insignias : [insFilter];
    let numTotal = 0,
      denTotal = 0;
    let numMdd = 0,
      denMdd = 0;
    let numMdf = 0,
      denMdf = 0;
    let count = 0,
      highs = 0,
      equals = 0,
      lows = 0;

    for (const a of list) {
      const pd = a.pd;
      if (pd == null || pd <= 0) continue;
      const w = a.peso && a.peso > 0 ? a.peso : 0;
      const m = (a.tipoMarca || '').toUpperCase();
      const isMdd = m.includes('PROPRIA') || m.includes('PRÓPRIA');

      for (const ins of targets) {
        const c = a.precos[ins];
        if (c == null || c <= 0) continue;
        const ratio = pd / c;
        if (w > 0) {
          numTotal += ratio * w;
          denTotal += w;
          if (isMdd) {
            numMdd += ratio * w;
            denMdd += w;
          } else {
            numMdf += ratio * w;
            denMdf += w;
          }
        }
        count++;
        const v = a.vars[ins];
        if (v != null) {
          if (v > 0.0001) highs++;
          else if (v < -0.0001) lows++;
          else equals++;
        }
      }
    }

    return {
      label,
      total: denTotal > 0 ? (numTotal / denTotal) * 100 : null,
      mdd: denMdd > 0 ? (numMdd / denMdd) * 100 : null,
      mdf: denMdf > 0 ? (numMdf / denMdf) * 100 : null,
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

  protected helBadge(
    a: ArtigoWeb,
    ins: InsigniaKey,
  ): { text: string; cls: string } | null {
    const v = a.vars[ins];
    if (v == null) return null;
    const sem =
      ins === 'CNT' || ins === 'LIDL' || ins === 'MCD'
        ? a.semanasHel?.[ins]
        : null;
    if (v > 0.0001) {
      return {
        text: sem && sem > 0 ? `H (${sem}s)` : 'HIGH',
        cls: 'bg-red-100 text-red-700',
      };
    }
    if (v < -0.0001) {
      return { text: 'LOW', cls: 'bg-emerald-100 text-emerald-700' };
    }
    return { text: 'EQ', cls: 'bg-gray-100 text-gray-600' };
  }

  protected fmtIndex(v: number | null): string {
    return v == null ? '—' : `${v.toFixed(1)}`;
  }

  protected fmtPrice(v: number | null): string {
    return v == null ? '—' : `${v.toFixed(2)} €`;
  }

  protected fmtVar(v: number | null): string {
    if (v == null) return '—';
    const pct = v * 100;
    return `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`;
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
    const header = [
      'Codigo',
      'Descricao',
      'Marca',
      'Area',
      'Diretor',
      'Gestor',
      'PD',
      'CNT',
      'LIDL',
      'MCD',
      'AUCHAN',
      'ITM',
      'ALDI',
    ];
    const data = rows.map((a) => [
      a.codigo,
      a.descricao,
      a.tipoMarca,
      a.area,
      a.diretor,
      a.gestor,
      a.pd ?? '',
      a.precos.CNT ?? '',
      a.precos.LIDL ?? '',
      a.precos.MCD ?? '',
      a.precos.AUCHAN ?? '',
      a.precos.ITM ?? '',
      a.precos.ALDI ?? '',
    ]);
    this.downloadHtmlExcel(
      header,
      data,
      `pvp_artigos_${this.semana() || 'atual'}.xls`,
    );
  }

  protected exportLevantamentosExcel(): void {
    const rows = this.filteredLevantamentos();
    const header = [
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
    const data = rows.map((r) => [
      r.codigo,
      r.descricao,
      r.insignia,
      r.loja,
      r.pvpPdPromo ?? '',
      r.pvpPdPrat ?? '',
      r.pvpPromo ?? '',
      r.pvpConvPromo ?? '',
      r.pvpPrateleira ?? '',
      r.pvpConvertido ?? '',
      r.descConcorrente,
      r.promoConc ? 'Promoção' : '',
    ]);
    this.downloadHtmlExcel(
      header,
      data,
      `levantamento_${this.semana() || 'atual'}_${this.selectedInsignia()}.xls`,
    );
  }

  private downloadHtmlExcel(
    header: string[],
    rows: any[][],
    filename: string,
  ): void {
    const esc = (v: any) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const html =
      '<html><head><meta charset="utf-8"></head><body><table border="1">' +
      '<thead><tr>' +
      header.map((h) => `<th>${esc(h)}</th>`).join('') +
      '</tr></thead><tbody>' +
      rows
        .map((r) => '<tr>' + r.map((c) => `<td>${esc(c)}</td>`).join('') + '</tr>')
        .join('') +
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
