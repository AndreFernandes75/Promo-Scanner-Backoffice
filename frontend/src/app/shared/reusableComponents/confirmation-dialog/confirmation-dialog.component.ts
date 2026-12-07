import { Component, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { ConfirmationDialogService } from 'core/services';
import { ButtonComponent } from 'shared/reusableComponents/io/button/button.component';

@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  imports: [TranslateModule, ButtonComponent],
  template: `
    @if (dialogState(); as state) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        (click)="onCancel()"
      >
        <div
          class="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
          (click)="$event.stopPropagation()"
        >
          <h3 class="text-lg font-bold text-gray-900">
            {{ state.titleKey | translate }}
          </h3>
          <p class="mt-2 text-sm text-gray-600">
            {{ state.messageKey | translate: state.messageParams }}
          </p>
          <div class="mt-6 flex justify-end gap-3">
            <app-button
              [isSecondary]="true"
              [label]="state.cancelLabelKey | translate"
              (buttonClick)="onCancel()"
            ></app-button>
            <app-button
              [isDanger]="!!state.isDangerousConfirm"
              [label]="state.confirmLabelKey | translate"
              (buttonClick)="onConfirm()"
            ></app-button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmationDialogComponent {
  private confirmationDialogService = inject(ConfirmationDialogService);
  protected dialogState = this.confirmationDialogService.dialogState;

  protected onConfirm(): void {
    this.confirmationDialogService.resolve(true);
  }

  protected onCancel(): void {
    this.confirmationDialogService.resolve(false);
  }
}
