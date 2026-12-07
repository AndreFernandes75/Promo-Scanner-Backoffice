import { Component, input, output } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';

@Component({
  selector: 'app-dialog-window',
  standalone: true,
  imports: [FontAwesomeModule],
  template: `
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
      (click)="clickBackgroundToClose() && dialogClosed.emit()"
    >
      <div
        class="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
        [class]="dialogWidthClasses()"
        (click)="$event.stopPropagation()"
      >
        <div
          class="flex items-center justify-between bg-primary-500 px-5 py-3.5 text-white"
        >
          <h2 class="text-base font-bold">{{ title() }}</h2>
          <button
            type="button"
            (click)="dialogClosed.emit()"
            class="rounded p-1 hover:bg-white/15"
            aria-label="Close"
          >
            <fa-icon [icon]="faXmark"></fa-icon>
          </button>
        </div>
        <div class="overflow-y-auto p-5">
          <ng-content></ng-content>
        </div>
      </div>
    </div>
  `,
})
export class DialogWindowComponent {
  title = input<string>('');
  dialogWidthClasses = input<string>('max-w-2xl');
  clickBackgroundToClose = input<boolean>(true);
  dialogClosed = output<void>();

  protected faXmark = faXmark;
}
