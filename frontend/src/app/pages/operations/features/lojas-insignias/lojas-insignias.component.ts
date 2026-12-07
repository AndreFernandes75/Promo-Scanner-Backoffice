import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { faPenToSquare, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import {
  ConfirmationDialogService,
  FormFieldConfig,
  LojaInsignia,
  LojaInsigniaService,
  RoleMappingService,
  SNACKBAR_DURATION_DEFAULT,
  SnackbarService,
  TableAction,
  TableColumn,
} from 'core';
import { TableComponent } from 'pages/operations/components/table/table.component';
import { RecordFormModalComponent } from 'pages/operations/components/record-form-modal/record-form-modal.component';

@Component({
  selector: 'app-lojas-insignias',
  standalone: true,
  imports: [TranslateModule, TableComponent, RecordFormModalComponent],
  template: `
    <div class="mx-auto max-w-5xl p-6">
      <div class="mb-6">
        <h1 class="text-2xl font-bold text-primary-700">
          {{ 'operations.lojas.title' | translate }}
        </h1>
        <p class="mt-1 text-sm text-gray-600">
          {{ 'operations.lojas.subtitle' | translate }}
        </p>
      </div>

      <app-table
        [items]="items()"
        [columns]="columns"
        [actions]="actions()"
        [createLabelKey]="canWrite() ? 'operations.lojas.create' : undefined"
        [exportFileName]="'lojas_insignias.csv'"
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
export class LojasInsigniasComponent implements OnInit {
  private service = inject(LojaInsigniaService);
  private confirmationDialog = inject(ConfirmationDialogService);
  private snackbar = inject(SnackbarService);
  private translate = inject(TranslateService);
  private roleMapping = inject(RoleMappingService);

  protected items = this.service.items;
  protected modalOpen = signal(false);
  protected editingRecord = signal<LojaInsignia | null>(null);

  protected canWrite = computed(() => this.roleMapping.userHasRole('write'));
  protected canDelete = computed(() => this.roleMapping.userHasRole('delete'));

  protected modalTitle = computed(() => {
    const rec = this.editingRecord();
    return rec
      ? this.translate.instant('operations.lojas.editTitle', { id: rec.id })
      : this.translate.instant('operations.lojas.createTitle');
  });

  protected defaultRecord: Partial<LojaInsignia> = {
    insignia: 'Continente',
    loja: '',
  };

  protected columns: TableColumn[] = [
    {
      key: 'id',
      labelKey: 'operations.lojas.columns.id',
      searchable: true,
      value: (item: LojaInsignia) => String(item.id),
    },
    {
      key: 'insignia',
      labelKey: 'operations.lojas.columns.insignia',
      searchable: true,
      value: (item: LojaInsignia) => item.insignia ?? '',
    },
    {
      key: 'loja',
      labelKey: 'operations.lojas.columns.loja',
      searchable: true,
      value: (item: LojaInsignia) => item.loja ?? '',
    },
  ];

  protected formFields: FormFieldConfig[] = [
    {
      key: 'insignia',
      labelKey: 'operations.lojas.columns.insignia',
      type: 'select',
      required: true,
      options: ['Continente', 'Cnt Bom Dia', 'Cnt Modelo', 'Continente Madeira', 'Mercadona', 'Auchan', 'Intermarché', 'Lidl', 'Aldi'],
    },
    { key: 'loja', labelKey: 'operations.lojas.columns.loja', type: 'text', required: true },
  ];

  protected actions = computed<TableAction[]>(() => {
    const list: TableAction[] = [];
    if (this.canWrite()) {
      list.push({
        id: 'edit',
        icon: faPenToSquare,
        tooltipKey: 'operations.actions.edit',
        iconClass: 'text-primary-600',
        handler: (item: LojaInsignia) => this.openEdit(item),
      });
    }
    if (this.canDelete()) {
      list.push({
        id: 'delete',
        icon: faTrashCan,
        tooltipKey: 'operations.actions.delete',
        iconClass: 'text-red-600',
        handler: (item: LojaInsignia) => this.confirmDelete(item),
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

  protected openEdit(item: LojaInsignia): void {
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
          loja: payload['loja'] || '',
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

  protected async confirmDelete(item: LojaInsignia): Promise<void> {
    const confirmed = await this.confirmationDialog.confirm({
      titleKey: 'operations.confirmDelete.title',
      messageKey: 'operations.confirmDelete.message',
      messageParams: {
        label: `${item.insignia} — ${item.loja}`,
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
