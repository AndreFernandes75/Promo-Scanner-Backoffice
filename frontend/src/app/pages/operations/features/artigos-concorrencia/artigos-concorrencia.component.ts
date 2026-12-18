import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { faPenToSquare, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import {
  ArtigoConcorrencia,
  ArtigoConcorrenciaService,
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

@Component({
  selector: 'app-artigos-concorrencia',
  standalone: true,
  imports: [TranslateModule, TableComponent, RecordFormModalComponent],
  template: `
    <div class="mx-auto max-w-7xl p-6">
      <div class="mb-6">
        <h1 class="text-2xl font-bold text-primary-700">
          {{ 'operations.concorrencia.title' | translate }}
        </h1>
        <p class="mt-1 text-sm text-gray-600">
          {{ 'operations.concorrencia.subtitle' | translate }}
        </p>
      </div>

      <app-table
        [paginated]="false"
        [items]="items()"
        [columns]="columns"
        [actions]="actions()"
        [createLabelKey]="
          canWrite() ? 'operations.concorrencia.create' : undefined
        "
        [exportFileName]="'artigos_concorrencia.csv'"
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
export class ArtigosConcorrenciaComponent implements OnInit {
  private service = inject(ArtigoConcorrenciaService);
  private confirmationDialog = inject(ConfirmationDialogService);
  private snackbar = inject(SnackbarService);
  private translate = inject(TranslateService);
  private roleMapping = inject(RoleMappingService);

  protected items = this.service.items;
  protected modalOpen = signal(false);
  protected editingRecord = signal<ArtigoConcorrencia | null>(null);

  protected canWrite = computed(() => this.roleMapping.userHasRole('write'));
  protected canDelete = computed(() => this.roleMapping.userHasRole('delete'));

  protected modalTitle = computed(() => {
    const rec = this.editingRecord();
    return rec
      ? this.translate.instant('operations.concorrencia.editTitle', {
          id: rec.id,
        })
      : this.translate.instant('operations.concorrencia.createTitle');
  });

  protected defaultRecord: Partial<ArtigoConcorrencia> = {
    insignia: 'Continente',
    fatorConversao: 1,
    pesoVariavelPermitido: false,
  };

  protected columns: TableColumn[] = [
    {
      key: 'id',
      labelKey: 'operations.concorrencia.columns.id',
      searchable: true,
      value: (item: ArtigoConcorrencia) => String(item.id),
    },
    {
      key: 'insignia',
      labelKey: 'operations.concorrencia.columns.insignia',
      searchable: true,
      value: (item: ArtigoConcorrencia) => item.insignia ?? '',
    },
    {
      key: 'codigoArtigo',
      labelKey: 'operations.concorrencia.columns.codigoArtigo',
      searchable: true,
      value: (item: ArtigoConcorrencia) => item.codigoArtigo ?? '',
    },
    {
      key: 'descricaoArtigoConcorrente',
      labelKey: 'operations.concorrencia.columns.descricaoArtigoConcorrente',
      searchable: true,
      value: (item: ArtigoConcorrencia) =>
        item.descricaoArtigoConcorrente ?? '',
    },
    {
      key: 'quantidadeLiquida',
      labelKey: 'operations.concorrencia.columns.quantidadeLiquida',
      value: (item: ArtigoConcorrencia) => item.quantidadeLiquida ?? '',
    },
    {
      key: 'quantidadeLiquidaPd',
      labelKey: 'operations.concorrencia.columns.quantidadeLiquidaPd',
      value: (item: ArtigoConcorrencia) => item.quantidadeLiquidaPd ?? '',
    },
    {
      key: 'fatorConversao',
      labelKey: 'operations.concorrencia.columns.fatorConversao',
      value: (item: ArtigoConcorrencia) =>
        item.fatorConversao !== null && item.fatorConversao !== undefined
          ? Number(item.fatorConversao).toFixed(4)
          : '—',
    },
    {
      key: 'pesoVariavelPermitido',
      labelKey: 'operations.concorrencia.columns.pesoVariavelPermitido',
      value: (item: ArtigoConcorrencia) =>
        item.pesoVariavelPermitido ? 'Sim' : 'Não',
    },
  ];

  protected formFields: FormFieldConfig[] = [
    {
      key: 'insignia',
      labelKey: 'operations.concorrencia.columns.insignia',
      type: 'select',
      required: true,
      options: ['Continente', 'Cnt Bom Dia', 'Cnt Modelo', 'Continente Madeira', 'Mercadona', 'Auchan', 'Intermarché', 'Lidl', 'Aldi'],
    },
    { key: 'codigoArtigo', labelKey: 'operations.concorrencia.columns.codigoArtigo', type: 'text', required: true },
    { key: 'descricaoArtigoConcorrente', labelKey: 'operations.concorrencia.columns.descricaoArtigoConcorrente', type: 'text', required: true },
    { key: 'quantidadeLiquida', labelKey: 'operations.concorrencia.columns.quantidadeLiquida', type: 'text' },
    { key: 'quantidadeLiquidaPd', labelKey: 'operations.concorrencia.columns.quantidadeLiquidaPd', type: 'text' },
    { key: 'fatorConversao', labelKey: 'operations.concorrencia.columns.fatorConversao', type: 'number', step: '0.0001', required: true },
    { key: 'pesoVariavelPermitido', labelKey: 'operations.concorrencia.columns.pesoVariavelPermitido', type: 'checkbox' },
  ];

  protected actions = computed<TableAction[]>(() => {
    const list: TableAction[] = [];
    if (this.canWrite()) {
      list.push({
        id: 'edit',
        icon: faPenToSquare,
        tooltipKey: 'operations.actions.edit',
        iconClass: 'text-primary-600',
        handler: (item: ArtigoConcorrencia) => this.openEdit(item),
      });
    }
    if (this.canDelete()) {
      list.push({
        id: 'delete',
        icon: faTrashCan,
        tooltipKey: 'operations.actions.delete',
        iconClass: 'text-red-600',
        handler: (item: ArtigoConcorrencia) => this.confirmDelete(item),
      });
    }
    return list;
  });

  ngOnInit(): void {
    this.service.getAll().subscribe();
  }

  protected openCreate(): void {
    this.editingRecord.set(null);
    this.modalOpen.set(true);
  }

  protected openEdit(item: ArtigoConcorrencia): void {
    this.editingRecord.set(item);
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
    this.editingRecord.set(null);
  }

  protected onSave(payload: Record<string, any>): void {
    const current = this.editingRecord();
    if (current) {
      this.service.update(current.id, payload).subscribe(() => {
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
          insignia: payload['insignia'] || 'Continente',
          codigoArtigo: payload['codigoArtigo'] || '',
          descricaoArtigoConcorrente:
            payload['descricaoArtigoConcorrente'] || '',
          quantidadeLiquida: payload['quantidadeLiquida'] || '',
          quantidadeLiquidaPd: payload['quantidadeLiquidaPd'] || '',
          fatorConversao: payload['fatorConversao'] ?? 1,
          pesoVariavelPermitido: Boolean(payload['pesoVariavelPermitido']),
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

  protected async confirmDelete(item: ArtigoConcorrencia): Promise<void> {
    const confirmed = await this.confirmationDialog.confirm({
      titleKey: 'operations.confirmDelete.title',
      messageKey: 'operations.confirmDelete.message',
      messageParams: {
        label: `${item.insignia} / ${item.codigoArtigo}`,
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
