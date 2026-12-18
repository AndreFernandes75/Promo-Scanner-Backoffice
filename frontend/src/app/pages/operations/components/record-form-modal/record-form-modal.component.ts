import { Component, effect, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ConfirmationDialogService } from 'core';
import { FormFieldConfig } from 'core/models';
import { ButtonComponent, DialogWindowComponent } from 'shared';

@Component({
  selector: 'app-record-form-modal',
  standalone: true,
  imports: [
    FormsModule,
    TranslateModule,
    ButtonComponent,
    DialogWindowComponent,
  ],
  template: `
    <app-dialog-window
      [title]="title()"
      [dialogWidthClasses]="'max-w-2xl'"
      (dialogClosed)="cancelled.emit()"
    >
      <form (ngSubmit)="onSubmit()" class="flex flex-col gap-4">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          @for (field of fields(); track field.key) {
            <div
              [class]="
                field.type === 'textarea' ? 'sm:col-span-2' : 'col-span-1'
              "
            >
              @if (field.type === 'checkbox') {
                <label class="mt-5 flex items-center gap-2 text-sm text-gray-800">
                  <input
                    type="checkbox"
                    [name]="field.key"
                    [(ngModel)]="formModel[field.key]"
                    class="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span class="font-medium">{{
                    field.labelKey | translate
                  }}</span>
                </label>
              } @else {
                <label
                  class="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-600"
                >
                  {{ field.labelKey | translate }}
                  @if (field.required) {
                    <span class="text-red-500">*</span>
                  }
                </label>

                @if (field.type === 'select') {
                  <select
                    [name]="field.key"
                    [required]="!!field.required"
                    [disabled]="isEditMode() && !!field.readonlyOnEdit"
                    [(ngModel)]="formModel[field.key]"
                    class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-100"
                  >
                    <option value="">—</option>
                    @for (opt of field.options ?? []; track opt) {
                      <option [value]="opt">{{ opt }}</option>
                    }
                  </select>
                } @else if (field.type === 'textarea') {
                  <textarea
                    rows="3"
                    [name]="field.key"
                    [required]="!!field.required"
                    [(ngModel)]="formModel[field.key]"
                    [placeholder]="field.placeholder ?? ''"
                    class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  ></textarea>
                } @else {
                  <input
                    [type]="field.type"
                    [step]="field.step ?? 'any'"
                    [name]="field.key"
                    [required]="!!field.required"
                    [disabled]="isEditMode() && !!field.readonlyOnEdit"
                    [(ngModel)]="formModel[field.key]"
                    [placeholder]="field.placeholder ?? ''"
                    class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-100"
                  />
                }
              }
            </div>
          }
        </div>

        <div class="mt-4 flex justify-end gap-3 border-t border-gray-100 pt-4">
          <app-button
            [isSecondary]="true"
            [label]="'operations.actions.cancel' | translate"
            (buttonClick)="cancelled.emit()"
          ></app-button>
          <app-button
            type="submit"
            [label]="'operations.actions.save' | translate"
          ></app-button>
        </div>
      </form>
    </app-dialog-window>
  `,
})
export class RecordFormModalComponent {
  title = input.required<string>();
  fields = input.required<FormFieldConfig[]>();
  initialValue = input<Record<string, any>>({});
  isEditMode = input<boolean>(false);

  saved = output<Record<string, any>>();
  cancelled = output<void>();

  private confirmationDialog = inject(ConfirmationDialogService);

  protected formModel: Record<string, any> = {};

  constructor() {
    effect(() => {
      const init = this.initialValue();
      const copy: Record<string, any> = {};
      for (const field of this.fields()) {
        const val = init[field.key];
        if (field.type === 'checkbox') {
          copy[field.key] = Boolean(val);
        } else {
          copy[field.key] = val ?? '';
        }
      }
      this.formModel = copy;
    });
  }

  protected async onSubmit(): Promise<void> {
    const confirmed = await this.confirmationDialog.confirm({
      titleKey: this.isEditMode()
        ? 'Confirmar Alteração'
        : 'Confirmar Criação',
      messageKey: this.isEditMode()
        ? 'Tens a certeza que pretendes guardar estas alterações na base de dados?'
        : 'Tens a certeza que pretendes criar este novo registo na base de dados?',
      confirmLabelKey: 'operations.actions.save',
      cancelLabelKey: 'operations.actions.cancel',
      isDangerousConfirm: false,
    });
    if (!confirmed) return;

    const result: Record<string, any> = {};
    for (const field of this.fields()) {
      const raw = this.formModel[field.key];
      if (field.type === 'number') {
        result[field.key] =
          raw === '' || raw === null || raw === undefined ? null : Number(raw);
      } else if (field.type === 'checkbox') {
        result[field.key] = Boolean(raw);
      } else {
        result[field.key] = raw;
      }
    }
    this.saved.emit(result);
  }
}
