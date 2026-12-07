import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { SnackbarService } from 'core/services';

@Component({
  selector: 'app-snackbar',
  standalone: true,
  imports: [AsyncPipe, FontAwesomeModule],
  template: `
    @if (snackbarService.isSnackbarActive$ | async) {
      <div
        class="fixed right-5 top-20 z-50 flex max-w-md items-start gap-3 rounded-lg px-4 py-3 shadow-lg"
        [class]="
          snackbarService.snackbarConfig.snackbar.bgColor +
          ' ' +
          snackbarService.snackbarConfig.snackbar.textColor
        "
      >
        <fa-icon
          [icon]="snackbarService.snackbarConfig.snackbar.icon"
          class="mt-0.5 text-lg"
        ></fa-icon>
        <div class="flex-1 text-sm">
          <div class="font-bold">{{ snackbarService.title }}</div>
          <div class="opacity-95">{{ snackbarService.message }}</div>
        </div>
        <button
          type="button"
          (click)="snackbarService.close()"
          class="ml-2 opacity-80 hover:opacity-100"
          aria-label="Close"
        >
          <fa-icon [icon]="faXmark"></fa-icon>
        </button>
      </div>
    }
  `,
})
export class SnackbarComponent {
  protected snackbarService = inject(SnackbarService);
  protected faXmark = faXmark;
}
