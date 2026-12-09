import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faCheckCircle,
  faCirclePlus,
  faRotate,
} from '@fortawesome/free-solid-svg-icons';
import {
  ArtigoNovoItem,
  ArtigosNovosService,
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
              Artigos Novos (Criados na App)
            </h1>
            @if (semanaAtual()) {
              <span
                class="rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-800"
              >
                Semana em curso: {{ semanaAtual() }}
              </span>
            }
            @if (proximaSemana()) {
              <span
                class="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800"
              >
                Aprovação alimenta semana: {{ proximaSemana() }}
              </span>
            }
          </div>
          <p class="mt-1 text-sm text-gray-600">
            Consulte artigos novos registados no terreno por semana e aprove os
            que devem passar a integrar o cabaz oficial da semana seguinte.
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
              [label]="
                'Adicionar ao Cabaz Oficial (' + selectedIds().size + ')'
              "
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
                      <button
                        type="button"
                        (click)="openApproveModal([item.id])"
                        class="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                      >
                        + Cabaz Oficial
                      </button>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- Modal de Confirmação de Aprovação -->
      @if (approveModalOpen()) {
        <app-dialog-window
          title="Aprovar para o Cabaz Semanal Oficial"
          [dialogWidthClasses]="'max-w-lg'"
          (dialogClosed)="approveModalOpen.set(false)"
        >
          <div class="flex flex-col gap-4">
            <p class="text-sm text-gray-700">
              Confirma que pretende aprovar
              <strong>{{ pendingApproveIds().length }} artigo(s)</strong> para
              passar(em) a fazer parte do <strong>cabaz oficial</strong> da
              semana seguinte (<strong>{{ semanaDestino() }}</strong>)?
            </p>
            <p class="text-xs text-gray-500">
              Para cada artigo sem código será gerado um
              <strong>código relacional aleatório único</strong> (não existente
              nos ficheiros .xlsx nem na BD). Serão também criados
              <strong>novos ficheiros .xlsx versionados com data/hora</strong>
              em <code>Cabazes/</code> e <code>Relacoes-Insignias/</code>.
            </p>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="mb-1 block text-xs font-semibold text-gray-600">
                  Semana destino
                </label>
                <app-text-input
                  [value]="semanaDestino()"
                  (valueChange)="semanaDestino.set($event)"
                  placeholder="202651"
                ></app-text-input>
              </div>
              <div>
                <label class="mb-1 block text-xs font-semibold text-gray-600">
                  N.º Cabaz
                </label>
                <app-text-input
                  [value]="numeroCabaz()"
                  (valueChange)="numeroCabaz.set($event)"
                  placeholder="230"
                ></app-text-input>
              </div>
            </div>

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
                Confirmo que revi o(s) artigo(s) selecionado(s) e pretendo
                aprová-lo(s), gerar o código relacional único e criar os
                ficheiros <code>.xlsx</code> oficiais versionados.
              </span>
            </label>

            <div class="flex justify-end gap-2 pt-2">
              <app-button
                [isSecondary]="true"
                label="Cancelar"
                (buttonClick)="approveModalOpen.set(false)"
              ></app-button>
              <app-button
                [disabled]="isApproving() || !approveConfirmed()"
                [label]="
                  isApproving()
                    ? 'A aprovar e gerar .xlsx...'
                    : 'Sim, aprovar e gerar ficheiros'
                "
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
  protected semanaDestino = signal<string>('');
  protected numeroCabaz = signal<string>('230');
  protected isApproving = signal<boolean>(false);

  protected canWrite = computed(() => this.roleMapping.userHasRole('write'));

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
    if (!ids.length) return;
    this.pendingApproveIds.set(ids);
    this.semanaDestino.set(this.proximaSemana() || '');
    this.approveConfirmed.set(false);
    this.approveModalOpen.set(true);
  }

  protected async confirmApprove(): Promise<void> {
    const ids = this.pendingApproveIds();
    if (!ids.length || !this.approveConfirmed()) return;
    this.isApproving.set(true);
    try {
      const res = await this.service.aprovar(
        ids,
        this.semanaDestino().trim() || undefined,
        this.numeroCabaz().trim() || '230',
        'CENTRAL TOTAL',
      );
      this.approveModalOpen.set(false);
      const filesCount = res.ficheirosGerados?.length ?? 0;
      this.snackbar
        .success(
          'Artigos aprovados e .xlsx versionados gerados',
          `${res.adicionadosCabaz} adicionado(s) à semana ${res.semanaDestino} · ${filesCount} ficheiro(s) .xlsx gerados no Drive`,
        )
        .during(6000)
        .show();
      await this.load();
    } catch (err: any) {
      this.snackbar
        .danger(
          'Erro ao aprovar artigos',
          err?.error?.error || err?.message || 'Falha na aprovação',
        )
        .during(5000)
        .show();
    } finally {
      this.isApproving.set(false);
    }
  }
}
