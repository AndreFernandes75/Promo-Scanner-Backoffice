import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { faPenToSquare, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import {
  CabazSemanal,
  CabazSemanalService,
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
import {
  DateRangeFilterComponent,
  weekOverlapsDateRange,
} from 'pages/operations/components/date-range-filter/date-range-filter.component';

@Component({
  selector: 'app-cabaz-semanal',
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
            {{ 'operations.cabaz.title' | translate }}
          </h1>
          <p class="mt-1 text-sm text-gray-600">
            {{ 'operations.cabaz.subtitle' | translate }}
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

      <app-table
        [paginated]="false"
        [items]="filteredItems()"
        [columns]="columns"
        [actions]="actions()"
        [createLabelKey]="canWrite() ? 'operations.cabaz.create' : undefined"
        [exportFileName]="'cabaz_semanal.csv'"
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
export class CabazSemanalComponent implements OnInit {
  private service = inject(CabazSemanalService);
  private confirmationDialog = inject(ConfirmationDialogService);
  private snackbar = inject(SnackbarService);
  private translate = inject(TranslateService);
  private roleMapping = inject(RoleMappingService);

  protected items = this.service.items;
  protected semanas = signal<string[]>([]);
  protected selectedSemana = signal<string>('');
  protected dateFrom = signal<string>('');
  protected dateTo = signal<string>('');
  protected modalOpen = signal(false);
  protected editingRecord = signal<CabazSemanal | null>(null);

  protected filteredItems = computed(() => {
    const list = this.items();
    const from = this.dateFrom();
    const to = this.dateTo();
    if (!from && !to) return list;
    return list.filter((item) => weekOverlapsDateRange(item.semana, from, to));
  });

  protected onDateFromChange(value: string): void {
    this.dateFrom.set(value);
    if (value && this.selectedSemana() !== 'ALL') {
      this.onSemanaChange('ALL');
    }
  }

  protected onDateToChange(value: string): void {
    this.dateTo.set(value);
    if (value && this.selectedSemana() !== 'ALL') {
      this.onSemanaChange('ALL');
    }
  }

  protected canWrite = computed(() => this.roleMapping.userHasRole('write'));
  protected canDelete = computed(() => this.roleMapping.userHasRole('delete'));

  protected modalTitle = computed(() => {
    const rec = this.editingRecord();
    return rec
      ? this.translate.instant('operations.cabaz.editTitle', { id: rec.id })
      : this.translate.instant('operations.cabaz.createTitle');
  });

  protected defaultRecord: Partial<CabazSemanal> = {
    semana: '202648',
    numeroCabaz: '230',
    descricaoCabaz: 'Central Total',
    tipoMarca: 'Própria',
    umv: 'KG',
    descricaoArea: 'Mercearia',
  };

  protected columns: TableColumn[] = [
    {
      key: 'id',
      labelKey: 'operations.cabaz.columns.id',
      searchable: true,
      value: (item: CabazSemanal) => String(item.id),
    },
    {
      key: 'semana',
      labelKey: 'operations.cabaz.columns.semana',
      searchable: true,
      value: (item: CabazSemanal) => item.semana ?? '',
    },
    {
      key: 'numeroCabaz',
      labelKey: 'operations.cabaz.columns.numeroCabaz',
      searchable: true,
      value: (item: CabazSemanal) =>
        `${item.numeroCabaz} (${item.descricaoCabaz || ''})`,
    },
    {
      key: 'codigoArtigo',
      labelKey: 'operations.cabaz.columns.codigoArtigo',
      searchable: true,
      value: (item: CabazSemanal) => item.codigoArtigo ?? '',
    },
    {
      key: 'descricaoArtigo',
      labelKey: 'operations.cabaz.columns.descricaoArtigo',
      searchable: true,
      value: (item: CabazSemanal) => item.descricaoArtigo ?? '',
    },
    {
      key: 'tipoMarca',
      labelKey: 'operations.cabaz.columns.tipoMarca',
      searchable: true,
      value: (item: CabazSemanal) => item.tipoMarca ?? '',
    },
    {
      key: 'quantidadeLiquida',
      labelKey: 'operations.cabaz.columns.quantidadeLiquida',
      value: (item: CabazSemanal) => {
        const qtd = (item.quantidadeLiquida ?? '').trim();
        const umv = (item.umv ?? '').trim();
        if (!qtd) return umv;
        if (!umv) return qtd;
        if (qtd.toUpperCase().endsWith(umv.toUpperCase())) return qtd;
        return `${qtd} ${umv}`;
      },
    },
    {
      key: 'descricaoArea',
      labelKey: 'operations.cabaz.columns.descricaoArea',
      searchable: true,
      value: (item: CabazSemanal) => item.descricaoArea ?? '',
    },
    {
      key: 'descricaoCategoria',
      labelKey: 'operations.cabaz.columns.descricaoCategoria',
      searchable: true,
      value: (item: CabazSemanal) => item.descricaoCategoria ?? '',
    },
  ];

  protected formFields: FormFieldConfig[] = [
    { key: 'semana', labelKey: 'operations.cabaz.columns.semana', type: 'text', required: true },
    {
      key: 'numeroCabaz',
      labelKey: 'operations.cabaz.columns.numeroCabaz',
      type: 'select',
      required: true,
      options: ['230', '181', '182', '183', '184', '185', '186'],
    },
    { key: 'codigoArtigo', labelKey: 'operations.cabaz.columns.codigoArtigo', type: 'text', required: true },
    { key: 'descricaoArtigo', labelKey: 'operations.cabaz.columns.descricaoArtigo', type: 'text', required: true },
    {
      key: 'tipoMarca',
      labelKey: 'operations.cabaz.columns.tipoMarca',
      type: 'select',
      options: ['Própria', 'Fornecedor', 'Primeiro Preço', 'Perecível'],
    },
    { key: 'quantidadeLiquida', labelKey: 'operations.cabaz.columns.quantidadeLiquida', type: 'text' },
    {
      key: 'umv',
      labelKey: 'operations.cabaz.columns.umv',
      type: 'select',
      options: ['KG', 'LT', 'UN', 'DOSE'],
    },
    { key: 'descricaoArea', labelKey: 'operations.cabaz.columns.descricaoArea', type: 'text' },
    { key: 'descricaoCategoria', labelKey: 'operations.cabaz.columns.descricaoCategoria', type: 'text' },
  ];

  protected actions = computed<TableAction[]>(() => {
    const list: TableAction[] = [];
    if (this.canWrite()) {
      list.push({
        id: 'edit',
        icon: faPenToSquare,
        tooltipKey: 'operations.actions.edit',
        iconClass: 'text-primary-600',
        handler: (item: CabazSemanal) => this.openEdit(item),
      });
    }
    if (this.canDelete()) {
      list.push({
        id: 'delete',
        icon: faTrashCan,
        tooltipKey: 'operations.actions.delete',
        iconClass: 'text-red-600',
        handler: (item: CabazSemanal) => this.confirmDelete(item),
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
      this.service.getAll(this.selectedSemana() || undefined).subscribe();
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

  protected openEdit(item: CabazSemanal): void {
    this.editingRecord.set(item);
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
    this.editingRecord.set(null);
  }

  protected onSave(payload: Record<string, any>): void {
    const current = this.editingRecord();
    const descricaoCabaz =
      payload['numeroCabaz'] === '230'
        ? 'Central Total'
        : `Parafarmácia ${payload['numeroCabaz']}`;

    if (current) {
      this.service
        .update(current.id, { ...payload, descricaoCabaz })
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
      this.service
        .create({
          semana: payload['semana'] || '202648',
          numeroCabaz: payload['numeroCabaz'] || '230',
          descricaoCabaz,
          codigoArtigo: payload['codigoArtigo'] || '',
          descricaoArtigo: payload['descricaoArtigo'] || '',
          tipoMarca: payload['tipoMarca'] || 'Própria',
          quantidadeLiquida: payload['quantidadeLiquida'] || '',
          umv: payload['umv'] || 'UN',
          descricaoArea: payload['descricaoArea'] || '',
          descricaoDivisao: '',
          descricaoFamilia: '',
          descricaoCategoria: payload['descricaoCategoria'] || '',
          descricaoSubCategoria: '',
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

  protected async confirmDelete(item: CabazSemanal): Promise<void> {
    const confirmed = await this.confirmationDialog.confirm({
      titleKey: 'operations.confirmDelete.title',
      messageKey: 'operations.confirmDelete.message',
      messageParams: {
        label: `${item.codigoArtigo} — ${item.descricaoArtigo}`,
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
