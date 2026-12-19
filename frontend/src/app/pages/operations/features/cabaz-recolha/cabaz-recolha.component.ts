import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { faPenToSquare, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import {
  CabazRecolha,
  CabazRecolhaService,
  ConfirmationDialogService,
  FormFieldConfig,
  RoleMappingService,
  SNACKBAR_DURATION_DEFAULT,
  SnackbarService,
  TableAction,
  TableColumn,
} from 'core';
import { TableComponent } from 'pages/operations/components/table/table.component';
import { RecordFormModalComponent } from 'pages/operations/components/record-form-modal/record-form-modal.component';
import { DateRangeFilterComponent } from 'pages/operations/components/date-range-filter/date-range-filter.component';

@Component({
  selector: 'app-cabaz-recolha',
  standalone: true,
  imports: [
    FormsModule,
    TranslateModule,
    TableComponent,
    RecordFormModalComponent,
    DateRangeFilterComponent,
  ],
  template: `
    <div class="mx-auto max-w-7xl p-6">
      <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-primary-700">
            {{ 'operations.recolha.title' | translate }}
          </h1>
          <p class="mt-1 text-sm text-gray-600">
            {{ 'operations.recolha.subtitle' | translate }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2">
            <label class="text-xs font-bold uppercase tracking-wide text-gray-600">
              Semana:
            </label>
            <select
              [ngModel]="selectedSemana()"
              (ngModelChange)="onSemanaChange($event)"
              class="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 focus:border-primary-500 focus:outline-none"
            >
              @for (sem of semanas(); track sem) {
                <option [value]="sem">{{ sem }}</option>
              }
              <option value="ALL">Todas</option>
            </select>
          </div>

          <app-date-range-filter
            [dateFrom]="dateFrom()"
            [dateTo]="dateTo()"
            (dateFromChange)="onDateFromChange($event)"
            (dateToChange)="onDateToChange($event)"
          ></app-date-range-filter>
        </div>
      </div>

      @if (filterShopper() || filterInsignia() || filterLoja()) {
        <div
          class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-200 bg-primary-50 px-4 py-2.5 text-xs text-primary-900"
        >
          <span>
            <strong>Submissão selecionada:</strong>
            @if (filterShopper()) {
              <span class="ml-1 font-semibold">{{ filterShopper() }}</span>
            }
            @if (filterInsignia()) {
              <span> · {{ filterInsignia() }}</span>
            }
            @if (filterLoja()) {
              <span> — {{ filterLoja() }}</span>
            }
            @if (dateFrom()) {
              <span> ({{ dateFrom() }})</span>
            }
          </span>
          <button
            type="button"
            (click)="clearSubmissionFilter()"
            class="rounded-lg bg-white px-2.5 py-1 font-semibold text-primary-700 shadow-sm transition hover:bg-primary-100"
          >
            Mostrar todas
          </button>
        </div>
      }

      <app-table
        [items]="filteredItems()"
        [columns]="columns"
        [actions]="actions()"
        [createLabelKey]="canWrite() ? 'operations.recolha.create' : undefined"
        [exportFileName]="'cabaz_recolha.csv'"
        (create)="openCreate()"
      ></app-table>

      @if (modalOpen()) {
        <app-record-form-modal
          [title]="modalTitle()"
          [fields]="formFields"
          [initialValue]="editingRecord() ?? defaultRecord"
          [isEditMode]="!!editingRecord()"
          (saved)="onSave($event)"
          (cancelled)="closeModal()"
        ></app-record-form-modal>
      }
    </div>
  `,
})
export class CabazRecolhaComponent implements OnInit {
  private service = inject(CabazRecolhaService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private confirmationDialog = inject(ConfirmationDialogService);
  private snackbar = inject(SnackbarService);
  private translate = inject(TranslateService);
  private roleMapping = inject(RoleMappingService);

  protected items = this.service.items;
  protected semanas = signal<string[]>([]);
  protected selectedSemana = signal<string>('');
  protected dateFrom = signal<string>('');
  protected dateTo = signal<string>('');
  protected filterShopper = signal<string>('');
  protected filterInsignia = signal<string>('');
  protected filterLoja = signal<string>('');
  protected modalOpen = signal(false);
  protected editingRecord = signal<CabazRecolha | null>(null);

  protected filteredItems = computed(() => {
    const list = this.items();
    const from = this.dateFrom();
    const to = this.dateTo();
    const shopper = this.filterShopper().trim().toLowerCase();
    const insignia = this.filterInsignia().trim().toLowerCase();
    const loja = this.filterLoja().trim().toLowerCase();
    if (!from && !to && !shopper && !insignia && !loja) return list;
    return list.filter((item) => {
      if (from || to) {
        const day = this.extractIsoDate(item.dataRecolha);
        if (!day) return false;
        if (from && day < from) return false;
        if (to && day > to) return false;
      }
      if (shopper && (item.username ?? '').trim().toLowerCase() !== shopper) {
        return false;
      }
      if (insignia && (item.insignia ?? '').trim().toLowerCase() !== insignia) {
        return false;
      }
      if (loja && (item.loja ?? '').trim().toLowerCase() !== loja) {
        return false;
      }
      return true;
    });
  });

  protected clearSubmissionFilter(): void {
    this.filterShopper.set('');
    this.filterInsignia.set('');
    this.filterLoja.set('');
    this.dateFrom.set('');
    this.dateTo.set('');
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
    this.reload();
  }

  protected extractIsoDate(value: unknown): string {
    if (!value) return '';
    if (Array.isArray(value) && value.length >= 3) {
      const [y, m, d] = value;
      return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    const str = String(value).trim();
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(str);
    return match ? match[1] : '';
  }

  protected onDateFromChange(value: string): void {
    this.dateFrom.set(value);
    if (value && this.selectedSemana() !== 'ALL') {
      this.selectedSemana.set('ALL');
    }
    this.reload();
  }

  protected onDateToChange(value: string): void {
    this.dateTo.set(value);
    if (value && this.selectedSemana() !== 'ALL') {
      this.selectedSemana.set('ALL');
    }
    this.reload();
  }

  private reload(): void {
    this.service
      .getAll(this.selectedSemana(), this.dateFrom(), this.dateTo())
      .subscribe();
  }

  protected canWrite = computed(() => this.roleMapping.userHasRole('write'));
  protected canDelete = computed(() => this.roleMapping.userHasRole('delete'));

  protected modalTitle = computed(() => {
    const rec = this.editingRecord();
    return rec
      ? this.translate.instant('operations.recolha.editTitle', { id: rec.id })
      : this.translate.instant('operations.recolha.createTitle');
  });

  protected defaultRecord: Partial<CabazRecolha> = {
    semana: '202648',
    username: 'claudia',
    insignia: 'Continente',
    loja: 'Loures',
    tipoMarca: 'Própria',
    umv: 'KG',
    pack: 'UN',
    recolhido: true,
    temPromocao: false,
    semEtiqueta: false,
    pesoVariavel: false,
  };

  protected columns: TableColumn[] = [
    {
      key: 'id',
      labelKey: 'operations.recolha.columns.id',
      searchable: true,
      value: (item: CabazRecolha) => String(item.id),
    },
    {
      key: 'semana',
      labelKey: 'operations.recolha.columns.semana',
      searchable: true,
      value: (item: CabazRecolha) => item.semana ?? '',
    },
    {
      key: 'dataRecolha',
      labelKey: 'operations.recolha.columns.dataRecolha',
      searchable: true,
      value: (item: CabazRecolha) =>
        this.extractIsoDate(item.dataRecolha) || '—',
    },
    {
      key: 'username',
      labelKey: 'operations.recolha.columns.username',
      searchable: true,
      value: (item: CabazRecolha) => item.username ?? '',
    },
    {
      key: 'loja',
      labelKey: 'operations.recolha.columns.loja',
      searchable: true,
      value: (item: CabazRecolha) => `${item.insignia} — ${item.loja}`,
    },
    {
      key: 'codigoArtigo',
      labelKey: 'operations.recolha.columns.codigoArtigo',
      searchable: true,
      value: (item: CabazRecolha) => item.codigoArtigo ?? '',
    },
    {
      key: 'descricaoArtigo',
      labelKey: 'operations.recolha.columns.descricaoArtigo',
      searchable: true,
      value: (item: CabazRecolha) => item.descricaoArtigo ?? '—',
    },
    {
      key: 'descricaoArtigoConcorrente',
      labelKey: 'operations.recolha.columns.descricaoArtigoConcorrente',
      searchable: true,
      value: (item: CabazRecolha) => item.descricaoArtigoConcorrente ?? '—',
    },
    {
      key: 'precoRegular',
      labelKey: 'operations.recolha.columns.precoRegular',
      value: (item: CabazRecolha) =>
        item.precoRegular !== null && item.precoRegular !== undefined
          ? `${item.precoRegular.toFixed(2)} €`
          : '—',
    },
    {
      key: 'precoPromocao',
      labelKey: 'operations.recolha.columns.precoPromocao',
      value: (item: CabazRecolha) =>
        item.precoPromocao !== null && item.precoPromocao !== undefined
          ? `${item.precoPromocao.toFixed(2)} €`
          : '—',
    },
    {
      key: 'precoConvertido',
      labelKey: 'operations.recolha.columns.precoConvertido',
      value: (item: CabazRecolha) =>
        item.precoConvertido !== null && item.precoConvertido !== undefined
          ? `${item.precoConvertido.toFixed(2)} €`
          : '—',
    },
    {
      key: 'conteudoLiquido',
      labelKey: 'operations.recolha.columns.conteudoLiquido',
      searchable: true,
      value: (item: CabazRecolha) => {
        const qtd = (item.conteudoLiquido ?? '').trim();
        const umv = (item.umv ?? '').trim();
        if (!qtd) return umv || '—';
        if (!umv || /[a-zA-Z]/.test(qtd)) return qtd;
        return `${qtd} ${umv}`;
      },
    },
    {
      key: 'pack',
      labelKey: 'operations.recolha.columns.pack',
      searchable: true,
      value: (item: CabazRecolha) => item.pack ?? 'UN',
    },
    {
      key: 'semEtiqueta',
      labelKey: 'operations.recolha.columns.semEtiqueta',
      value: (item: CabazRecolha) => (item.semEtiqueta ? 'Sim' : 'Não'),
    },
    {
      key: 'observacoes',
      labelKey: 'operations.recolha.columns.observacoes',
      searchable: true,
      value: (item: CabazRecolha) => item.observacoes ?? '',
    },
  ];

  protected formFields: FormFieldConfig[] = [
    { key: 'semana', labelKey: 'operations.recolha.columns.semana', type: 'text', required: true },
    { key: 'username', labelKey: 'operations.recolha.columns.username', type: 'text', required: true },
    {
      key: 'insignia',
      labelKey: 'operations.concorrencia.columns.insignia',
      type: 'select',
      required: true,
      options: ['Continente', 'Cnt Bom Dia', 'Cnt Modelo', 'Continente Madeira', 'Mercadona', 'Auchan', 'Intermarché', 'Lidl', 'Aldi'],
    },
    { key: 'loja', labelKey: 'operations.lojas.columns.loja', type: 'text', required: true },
    { key: 'codigoArtigo', labelKey: 'operations.recolha.columns.codigoArtigo', type: 'text', required: true },
    { key: 'precoRegular', labelKey: 'operations.recolha.columns.precoRegular', type: 'number', step: '0.01' },
    { key: 'precoPromocao', labelKey: 'operations.recolha.columns.precoPromocao', type: 'number', step: '0.01' },
    { key: 'precoConvertido', labelKey: 'operations.recolha.columns.precoConvertido', type: 'number', step: '0.01' },
    { key: 'conteudoLiquido', labelKey: 'operations.recolha.columns.conteudoLiquido', type: 'text' },
    {
      key: 'pack',
      labelKey: 'operations.recolha.columns.pack',
      type: 'select',
      options: ['UN', 'PK2', 'PK3', 'PK4', 'PK6', 'PK8', 'PK10', 'PK12', 'PK24'],
    },
    { key: 'semEtiqueta', labelKey: 'operations.recolha.columns.semEtiqueta', type: 'checkbox' },
    { key: 'observacoes', labelKey: 'operations.recolha.columns.observacoes', type: 'textarea' },
  ];

  protected actions = computed<TableAction[]>(() => {
    const list: TableAction[] = [];
    if (this.canWrite()) {
      list.push({
        id: 'edit',
        icon: faPenToSquare,
        tooltipKey: 'operations.actions.edit',
        iconClass: 'text-primary-600',
        handler: (item: CabazRecolha) => this.openEdit(item),
      });
    }
    if (this.canDelete()) {
      list.push({
        id: 'delete',
        icon: faTrashCan,
        tooltipKey: 'operations.actions.delete',
        iconClass: 'text-red-600',
        handler: (item: CabazRecolha) => this.confirmDelete(item),
      });
    }
    return list;
  });

  ngOnInit(): void {
    this.service.getSemanas().subscribe((sems) => {
      this.semanas.set(sems);
      if (sems.length > 0 && !this.selectedSemana()) {
        this.selectedSemana.set(sems[0]);
      }
      this.reload();
    });

    this.route.queryParams.subscribe((params) => {
      const hasFilter =
        params['shopper'] || params['insignia'] || params['loja'] || params['data'];
      if (params['semana']) {
        this.selectedSemana.set(params['semana']);
      }
      this.filterShopper.set(params['shopper'] || '');
      this.filterInsignia.set(params['insignia'] || '');
      this.filterLoja.set(params['loja'] || '');
      if (params['data']) {
        this.dateFrom.set(params['data']);
        this.dateTo.set(params['data']);
      }
      if (hasFilter || params['semana']) {
        this.reload();
      }
    });
  }

  protected onSemanaChange(sem: string): void {
    this.selectedSemana.set(sem);
    this.service.getAll(sem).subscribe();
  }

  protected openCreate(): void {
    this.editingRecord.set(null);
    this.modalOpen.set(true);
  }

  protected openEdit(item: CabazRecolha): void {
    this.editingRecord.set(item);
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
    this.editingRecord.set(null);
  }

  protected onSave(payload: Record<string, any>): void {
    const current = this.editingRecord();
    const temPromocao =
      payload['precoPromocao'] !== null &&
      payload['precoPromocao'] !== undefined &&
      Number(payload['precoPromocao']) > 0;

    if (current) {
      this.service
        .update(current.id, { ...payload, temPromocao })
        .subscribe(() => {
          this.closeModal();
          this.snackbar
            .success(
              this.translate.instant('snackbar.saved.title'),
              this.translate.instant('snackbar.saved.message'),
            )
            .during(SNACKBAR_DURATION_DEFAULT)
            .show();
        });
    } else {
      const now = new Date().toISOString();
      this.service
        .create({
          userId: 1,
          username: payload['username'] || 'admin',
          lojaInsigniaId: 1,
          insignia: payload['insignia'] || 'Continente',
          loja: payload['loja'] || '',
          semana: payload['semana'] || '202648',
          codigoArtigo: payload['codigoArtigo'] || '',
          precoRegular: payload['precoRegular'],
          precoPromocao: payload['precoPromocao'],
          precoConvertido: payload['precoConvertido'] ?? payload['precoRegular'],
          precoPromoConvertido: payload['precoPromocao'],
          temPromocao,
          recolhido: true,
          semEtiqueta: Boolean(payload['semEtiqueta']),
          pesoVariavel: false,
          dataRecolha: now.slice(0, 19),
          diaRecolha: now.slice(0, 10),
          tipoMarca: 'Própria',
          conteudoLiquido: '',
          umv: 'UN',
          pack: payload['pack'] || 'UN',
          observacoes: payload['observacoes'] || '',
        })
        .subscribe(() => {
          this.closeModal();
          this.snackbar
            .success(
              this.translate.instant('snackbar.created.title'),
              this.translate.instant('snackbar.created.message'),
            )
            .during(SNACKBAR_DURATION_DEFAULT)
            .show();
        });
    }
  }

  protected async confirmDelete(item: CabazRecolha): Promise<void> {
    const confirmed = await this.confirmationDialog.confirm({
      titleKey: 'operations.confirmDelete.title',
      messageKey: 'operations.confirmDelete.message',
      messageParams: {
        label: `#${item.id} (${item.codigoArtigo} — ${item.insignia} ${item.loja})`,
      },
      confirmLabelKey: 'operations.confirmDelete.confirm',
      cancelLabelKey: 'operations.confirmDelete.cancel',
      isDangerousConfirm: true,
    });
    if (confirmed) {
      this.service.delete(item.id).subscribe(() => {
        this.snackbar
          .success(
            this.translate.instant('snackbar.deleted.title'),
            this.translate.instant('snackbar.deleted.message'),
          )
          .during(SNACKBAR_DURATION_DEFAULT)
          .show();
      });
    }
  }
}
