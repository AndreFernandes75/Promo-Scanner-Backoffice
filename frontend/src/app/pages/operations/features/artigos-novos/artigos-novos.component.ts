import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faCheckCircle,
  faCirclePlus,
  faRotate,
} from '@fortawesome/free-solid-svg-icons';
import {
  ArtigoNovoItem,
  ArtigosNovosService,
  CabazAtualItem,
  RoleMappingService,
  SNACKBAR_DURATION_DEFAULT,
  SnackbarService,
} from 'core';
import {
  ButtonComponent,
  DialogWindowComponent,
  LoadingIndicatorComponent,
  TextInputComponent,
} from 'shared';

@Component({
  selector: 'app-artigos-novos',
  standalone: true,
  imports: [
    FormsModule,
    TranslateModule,
    FontAwesomeModule,
    ButtonComponent,
    DialogWindowComponent,
    LoadingIndicatorComponent,
    TextInputComponent,
  ],
  template: `
    <div class="mx-auto max-w-7xl p-6">
      <!-- Cabeçalho + Semana em Curso -->
      <div class="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-3">
            <h1 class="text-2xl font-bold text-primary-700">
              {{ 'artigosNovos.title' | translate }}
            </h1>
            @if (semanaAtual()) {
              <span
                class="rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-800"
              >
                {{ 'artigosNovos.currentWeek' | translate }}: {{ semanaAtual() }}
              </span>
            }
            @if (proximaSemana()) {
              <span
                class="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800"
              >
                {{ 'artigosNovos.nextWeek' | translate }}: {{ proximaSemana() }}
              </span>
            }
          </div>
          <p class="mt-1 text-sm text-gray-600">
            Consulte artigos novos registados no terreno por semana e aprove-os,
            relacionando o EAN levantado com um artigo do cabaz atual. A
            relação passa a valer na semana seguinte, só para a insígnia levantada.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <app-button
            [isSecondary]="true"
            [leftIcon]="faRotate"
            label="Atualizar"
            (buttonClick)="load()"
          ></app-button>

          @if (canWrite() && selectedIds().size > 0) {
            <app-button
              [leftIcon]="faCirclePlus"
              [label]="'Aprovar (' + selectedIds().size + ')'"
              (buttonClick)="openApproveModal(selectedIdsArray())"
            ></app-button>
          }
        </div>
      </div>

      <!-- Barra de Filtros -->
      <div
        class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm"
      >
        <div class="flex flex-wrap items-center gap-3">
          <label class="text-xs font-bold uppercase tracking-wide text-gray-600">
            Filtrar por semana:
          </label>
          <select
            [ngModel]="selectedSemana()"
            (ngModelChange)="onSemanaChange($event)"
            class="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 focus:border-primary-500 focus:outline-none"
          >
            <option value="ALL">Todas as semanas</option>
            @for (sem of semanasDisponiveis(); track sem) {
              <option [value]="sem">{{ sem }}</option>
            }
          </select>

          <span class="text-xs text-gray-500">
            {{ filteredItems().length }} artigo(s)
          </span>
        </div>

        <div class="w-full sm:w-72">
          <app-text-input
            [value]="searchTerm()"
            (valueChange)="searchTerm.set($event)"
            placeholder="Pesquisar descrição, EAN, loja..."
          ></app-text-input>
        </div>
      </div>

      @if (errorMsg()) {
        <div
          class="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {{ errorMsg() }}
        </div>
      }

      @if (isLoading()) {
        <app-loading-indicator></app-loading-indicator>
      } @else if (filteredItems().length === 0) {
        <div
          class="rounded-xl border border-gray-200 bg-white px-6 py-12 text-center text-sm text-gray-500 shadow-sm"
        >
          Nenhum artigo novo encontrado para o filtro selecionado.
        </div>
      } @else {
        <div
          class="max-h-[68vh] overflow-auto rounded-xl border border-gray-200 bg-white shadow-sm"
        >
          <table class="min-w-full divide-y divide-gray-200 text-left text-sm">
            <thead class="sticky top-0 z-10 bg-primary-500 text-white shadow-sm">
              <tr>
                @if (canWrite()) {
                  <th class="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      [checked]="allPendingSelected()"
                      (change)="toggleSelectAll($event)"
                      title="Selecionar pendentes"
                    />
                  </th>
                }
                <th class="px-3 py-3 font-semibold">Semana</th>
                <th class="px-3 py-3 font-semibold">EAN / Código</th>
                <th class="px-3 py-3 font-semibold">Descrição</th>
                <th class="px-3 py-3 font-semibold">Insígnia / Loja</th>
                <th class="px-3 py-3 font-semibold">PVP Reg.</th>
                <th class="px-3 py-3 font-semibold">PVP Promo</th>
                <th class="px-3 py-3 font-semibold">Estado</th>
                @if (canWrite()) {
                  <th class="px-3 py-3 text-right font-semibold">Ação</th>
                }
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              @for (item of filteredItems(); track item.id) {
                <tr class="transition hover:bg-primary-50/40">
                  @if (canWrite()) {
                    <td class="px-3 py-3">
                      <input
                        type="checkbox"
                        [checked]="selectedIds().has(item.id)"
                        (change)="toggleSelect(item.id)"
                      />
                    </td>
                  }
                  <td class="whitespace-nowrap px-3 py-3 font-semibold text-gray-800">
                    {{ item.semana || '—' }}
                  </td>
                  <td class="whitespace-nowrap px-3 py-3 text-xs text-gray-700">
                    <div class="font-mono">{{ item.ean || '—' }}</div>
                    <div class="text-gray-400">
                      {{ item.codigo_artigo || 'APP-' + item.id }}
                    </div>
                  </td>
                  <td class="px-3 py-3 font-medium text-gray-900">
                    <div>{{ item.descricao_artigo || '—' }}</div>
                    <div class="text-xs text-gray-500">
                      {{ item.tipo_marca || '' }}
                      {{ item.conteudo_liquido ? '· ' + item.conteudo_liquido : '' }}
                      {{ item.umv ? '· ' + item.umv : '' }}
                    </div>
                  </td>
                  <td class="px-3 py-3 text-xs text-gray-700">
                    <div class="font-semibold">{{ item.insignia || '—' }}</div>
                    <div class="text-gray-500">{{ item.loja || '' }}</div>
                  </td>
                  <td class="whitespace-nowrap px-3 py-3 text-gray-800">
                    {{ item.preco_regular != null ? (item.preco_regular.toFixed(2) + ' €') : '—' }}
                  </td>
                  <td class="whitespace-nowrap px-3 py-3 text-gray-800">
                    {{ item.preco_promocao != null ? (item.preco_promocao.toFixed(2) + ' €') : '—' }}
                  </td>
                  <td class="whitespace-nowrap px-3 py-3">
                    @if (item.validado) {
                      <span
                        class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                      >
                        <fa-icon [icon]="faCheckCircle"></fa-icon>
                        Aprovado
                      </span>
                    } @else {
                      <span
                        class="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
                      >
                        Pendente
                      </span>
                    }
                  </td>
                  @if (canWrite()) {
                    <td class="whitespace-nowrap px-3 py-3 text-right">
                      @if (!item.validado) {
                        <button
                          type="button"
                          (click)="openApproveModal([item.id])"
                          class="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        >
                          Aprovar
                        </button>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- Modal de Aprovação: mapeamento do artigo novo para um artigo do cabaz atual -->
      @if (approveModalOpen() && artigoEmMapeamento(); as art) {
        <app-dialog-window
          title="Aprovar: relacionar com artigo do cabaz semanal"
          [dialogWidthClasses]="'max-w-5xl'"
          (dialogClosed)="closeApproveModal()"
        >
          <div class="flex flex-col gap-4">
            @if (pendingApproveIds().length > 1) {
              <p class="text-xs font-semibold text-gray-500">
                Artigo {{ approveIndex() + 1 }} de {{ pendingApproveIds().length }}
              </p>
            }

            <!-- Artigo novo levantado -->
            <div class="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-500">
                Artigo novo levantado
              </div>
              <div class="mt-1 font-semibold text-gray-900">
                {{ art.descricao_artigo || '—' }}
              </div>
              <div class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-700">
                <span>EAN: <span class="font-mono">{{ art.ean || '—' }}</span></span>
                <span>Insígnia: <strong>{{ art.insignia || '—' }}</strong></span>
                <span>Loja: {{ art.loja || '—' }}</span>
                <span>
                  PVP: {{ art.preco_regular != null ? art.preco_regular.toFixed(2) + ' €' : '—' }}
                </span>
              </div>
            </div>

            <!-- Tabela do cabaz atual -->
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wide text-gray-600">
                Cabaz semanal {{ cabazSemana() }} · {{ cabazFiltrado().length }} artigo(s)
              </span>
              <div class="w-full sm:w-80">
                <app-text-input
                  [value]="cabazSearch()"
                  (valueChange)="cabazSearch.set($event)"
                  placeholder="Pesquisar código, descrição, marca, cabaz..."
                ></app-text-input>
              </div>
            </div>

            @if (isLoadingCabaz()) {
              <app-loading-indicator></app-loading-indicator>
            } @else {
              <div class="max-h-[40vh] overflow-auto rounded-lg border border-gray-200">
                <table class="min-w-full divide-y divide-gray-200 text-left text-xs">
                  <thead class="sticky top-0 bg-primary-500 text-white">
                    <tr>
                      <th class="w-8 px-2 py-2"></th>
                      <th class="px-2 py-2 font-semibold">Código</th>
                      <th class="px-2 py-2 font-semibold">Descrição</th>
                      <th class="px-2 py-2 font-semibold">Marca / UMV</th>
                      <th class="px-2 py-2 font-semibold">Cabaz</th>
                      <th class="px-2 py-2 font-semibold">Relação {{ art.insignia }}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-100">
                    @for (c of cabazVisivel(); track c.codigo_artigo) {
                      <tr
                        class="cursor-pointer transition hover:bg-primary-50/60"
                        [class.bg-emerald-50]="codigoSelecionado() === c.codigo_artigo"
                        (click)="codigoSelecionado.set(c.codigo_artigo)"
                      >
                        <td class="px-2 py-2">
                          <input
                            type="radio"
                            name="artigoCabaz"
                            [checked]="codigoSelecionado() === c.codigo_artigo"
                          />
                        </td>
                        <td class="whitespace-nowrap px-2 py-2 font-mono">{{ c.codigo_artigo }}</td>
                        <td class="px-2 py-2 font-medium text-gray-900">{{ c.descricao_artigo || '—' }}</td>
                        <td class="px-2 py-2 text-gray-600">
                          {{ c.tipo_marca || '' }} {{ c.umv ? '· ' + c.umv : '' }}
                        </td>
                        <td class="px-2 py-2 text-gray-600">{{ c.cabazes || '' }}</td>
                        <td class="px-2 py-2">
                          @if (c.tem_relacao) {
                            <span class="rounded-full bg-sky-100 px-2 py-0.5 font-semibold text-sky-800">
                              Já existe
                            </span>
                          } @else {
                            <span class="text-gray-400">—</span>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
                @if (cabazFiltrado().length > cabazVisivel().length) {
                  <p class="px-3 py-2 text-center text-xs text-gray-500">
                    A mostrar {{ cabazVisivel().length }} de {{ cabazFiltrado().length }}. Refine a pesquisa.
                  </p>
                }
              </div>
            }

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label class="mb-1 block text-xs font-semibold text-gray-600">
                  Fator de conversão
                </label>
                <app-text-input
                  [value]="fatorConversao()"
                  (valueChange)="fatorConversao.set($event)"
                  placeholder="1"
                ></app-text-input>
              </div>
              <label class="flex items-center gap-2 pt-5 text-xs text-gray-700">
                <input
                  type="checkbox"
                  [ngModel]="pesoVariavel()"
                  (ngModelChange)="pesoVariavel.set($event)"
                />
                Artigo de peso variável
              </label>
            </div>

            @if (artigoCabazSelecionado(); as sel) {
              <label
                class="flex cursor-pointer items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
              >
                <input
                  type="checkbox"
                  class="mt-0.5"
                  [ngModel]="approveConfirmed()"
                  (ngModelChange)="approveConfirmed.set($event)"
                />
                <span>
                  Confirmo que o EAN <strong class="font-mono">{{ art.ean }}</strong>
                  ({{ art.insignia }}) passa a corresponder ao artigo
                  <strong>{{ sel.codigo_artigo }} – {{ sel.descricao_artigo }}</strong>
                  a partir da semana <strong>{{ proximaSemana() }}</strong>. Serão
                  criadas novas versões dos ficheiros <code>.xlsx</code> de EANs e de
                  Relações de Insígnias. A semana atual não é alterada.
                </span>
              </label>
            }

            <div class="flex justify-end gap-2 pt-2">
              <app-button
                [isSecondary]="true"
                label="Cancelar"
                (buttonClick)="closeApproveModal()"
              ></app-button>
              @if (pendingApproveIds().length > 1) {
                <app-button
                  [isSecondary]="true"
                  label="Saltar"
                  (buttonClick)="nextApprove()"
                ></app-button>
              }
              <app-button
                [disabled]="isApproving() || !approveConfirmed() || !codigoSelecionado()"
                [label]="isApproving() ? 'A guardar...' : 'Confirmar e aprovar'"
                (buttonClick)="confirmApprove()"
              ></app-button>
            </div>
          </div>
        </app-dialog-window>
      }
    </div>
  `,
})
export class ArtigosNovosComponent implements OnInit {
  private service = inject(ArtigosNovosService);
  private snackbar = inject(SnackbarService);
  private roleMapping = inject(RoleMappingService);

  protected faRotate = faRotate;
  protected faCirclePlus = faCirclePlus;
  protected faCheckCircle = faCheckCircle;

  protected items = signal<ArtigoNovoItem[]>([]);
  protected semanaAtual = signal<string>('');
  protected proximaSemana = signal<string>('');
  protected semanasDisponiveis = signal<string[]>([]);
  protected selectedSemana = signal<string>('ALL');
  protected searchTerm = signal<string>('');
  protected isLoading = signal<boolean>(false);
  protected errorMsg = signal<string | null>(null);

  protected selectedIds = signal<Set<number>>(new Set());
  protected approveModalOpen = signal<boolean>(false);
  protected approveConfirmed = signal<boolean>(false);
  protected pendingApproveIds = signal<number[]>([]);
  protected approveIndex = signal<number>(0);
  protected isApproving = signal<boolean>(false);

  // Mapeamento para o cabaz atual
  protected cabazItems = signal<CabazAtualItem[]>([]);
  protected cabazSemana = signal<string>('');
  protected cabazSearch = signal<string>('');
  protected isLoadingCabaz = signal<boolean>(false);
  protected codigoSelecionado = signal<string | null>(null);
  protected fatorConversao = signal<string>('1');
  protected pesoVariavel = signal<boolean>(false);

  protected canWrite = computed(() =>
    this.roleMapping.userHasRole('artigos-novos-mapear'),
  );

  protected artigoEmMapeamento = computed<ArtigoNovoItem | null>(() => {
    const id = this.pendingApproveIds()[this.approveIndex()];
    return this.items().find((i) => i.id === id) ?? null;
  });

  protected cabazFiltrado = computed(() => {
    const term = this.cabazSearch().trim().toLowerCase();
    if (!term) return this.cabazItems();
    return this.cabazItems().filter((c) =>
      [c.codigo_artigo, c.descricao_artigo, c.tipo_marca, c.cabazes]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term)),
    );
  });

  protected cabazVisivel = computed(() => this.cabazFiltrado().slice(0, 300));

  protected artigoCabazSelecionado = computed(
    () =>
      this.cabazItems().find(
        (c) => c.codigo_artigo === this.codigoSelecionado(),
      ) ?? null,
  );

  protected selectedIdsArray = computed(() => Array.from(this.selectedIds()));

  protected filteredItems = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.items();
    return this.items().filter((i) =>
      [
        i.descricao_artigo,
        i.ean,
        i.codigo_artigo,
        i.insignia,
        i.loja,
        i.tipo_marca,
        i.username,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term)),
    );
  });

  protected allPendingSelected = computed(() => {
    const list = this.filteredItems();
    if (!list.length) return false;
    const sel = this.selectedIds();
    return list.every((i) => sel.has(i.id));
  });

  ngOnInit(): void {
    this.load();
  }

  protected async load(): Promise<void> {
    this.isLoading.set(true);
    this.errorMsg.set(null);
    try {
      const res = await this.service.listar(this.selectedSemana());
      this.semanaAtual.set(res.semanaAtual);
      this.proximaSemana.set(res.proximaSemana);
      this.semanasDisponiveis.set(res.semanasDisponiveis ?? []);
      this.items.set(res.items ?? []);
      this.selectedIds.set(new Set());
    } catch (err: any) {
      this.errorMsg.set(
        err?.error?.error ||
          err?.message ||
          'Erro ao carregar artigos novos',
      );
    } finally {
      this.isLoading.set(false);
    }
  }

  protected onSemanaChange(sem: string): void {
    this.selectedSemana.set(sem);
    this.load();
  }

  protected toggleSelect(id: number): void {
    const next = new Set(this.selectedIds());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.selectedIds.set(next);
  }

  protected toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (!checked) {
      this.selectedIds.set(new Set());
      return;
    }
    this.selectedIds.set(new Set(this.filteredItems().map((i) => i.id)));
  }

  protected openApproveModal(ids: number[]): void {
    const pendentes = ids.filter(
      (id) => !this.items().find((i) => i.id === id)?.validado,
    );
    if (!pendentes.length) return;
    this.pendingApproveIds.set(pendentes);
    this.approveIndex.set(0);
    this.approveModalOpen.set(true);
    this.prepararMapeamento();
  }

  protected closeApproveModal(): void {
    this.approveModalOpen.set(false);
    this.pendingApproveIds.set([]);
  }

  protected nextApprove(): void {
    if (this.approveIndex() + 1 >= this.pendingApproveIds().length) {
      this.closeApproveModal();
      void this.load();
      return;
    }
    this.approveIndex.set(this.approveIndex() + 1);
    this.prepararMapeamento();
  }

  private async prepararMapeamento(): Promise<void> {
    this.codigoSelecionado.set(null);
    this.approveConfirmed.set(false);
    this.fatorConversao.set('1');
    this.pesoVariavel.set(false);
    this.cabazSearch.set(
      (this.artigoEmMapeamento()?.descricao_artigo ?? '').split(' ')[0] ?? '',
    );
    this.isLoadingCabaz.set(true);
    try {
      const res = await this.service.cabazAtual(
        this.artigoEmMapeamento()?.insignia,
      );
      this.cabazItems.set(res.items ?? []);
      this.cabazSemana.set(res.semana);
    } catch (err: any) {
      this.snackbar
        .danger(
          'Erro ao carregar o cabaz semanal',
          err?.error?.error || err?.message || 'Falha ao carregar',
        )
        .during(5000)
        .show();
    } finally {
      this.isLoadingCabaz.set(false);
    }
  }

  protected async confirmApprove(): Promise<void> {
    const art = this.artigoEmMapeamento();
    const codigo = this.codigoSelecionado();
    if (!art || !codigo || !this.approveConfirmed()) return;
    const fator = Number(this.fatorConversao().replace(',', '.'));
    if (!Number.isFinite(fator) || fator <= 0) {
      this.snackbar
        .danger('Fator de conversão inválido', 'Indique um número maior que 0')
        .during(4000)
        .show();
      return;
    }
    this.isApproving.set(true);
    try {
      const res = await this.service.mapear(
        art.id,
        codigo,
        fator,
        this.pesoVariavel(),
      );
      const filesCount = res.ficheirosGerados?.length ?? 0;
      const avisos = res.avisos?.length ? ` · Avisos: ${res.avisos.join('; ')}` : '';
      this.snackbar
        .success(
          'Artigo aprovado e relacionado',
          `EAN ${res.ean} (${res.insignia}) → ${res.codigoArtigo} a partir da semana ${res.semanaDestino} · ${filesCount} ficheiro(s) .xlsx gerados${avisos}`,
        )
        .during(7000)
        .show();
      this.items.set(
        this.items().map((i) =>
          i.id === art.id ? { ...i, validado: true, codigo_artigo: codigo } : i,
        ),
      );
      this.nextApprove();
    } catch (err: any) {
      this.snackbar
        .danger(
          'Erro ao aprovar artigo',
          err?.error?.error || err?.message || 'Falha na aprovação',
        )
        .during(6000)
        .show();
    } finally {
      this.isApproving.set(false);
    }
  }
}
