import { Component, input, output } from '@angular/core';
import {
  FontAwesomeModule,
  IconDefinition,
} from '@fortawesome/angular-fontawesome';
import { ButtonComponent } from 'shared/reusableComponents/io/button/button.component';

@Component({
  selector: 'app-menu-option-card',
  standalone: true,
  imports: [FontAwesomeModule, ButtonComponent],
  template: `
    <div
      class="flex h-full flex-col justify-between rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-primary-400 hover:shadow-md"
    >
      <div>
        <div class="flex items-center gap-3">
          @if (icon()) {
            <div
              class="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-50 text-primary-600"
            >
              <fa-icon [icon]="icon()!" class="text-xl"></fa-icon>
            </div>
          }
          <h3 class="text-lg font-bold text-gray-900">{{ title() }}</h3>
        </div>
        <p class="mt-3 text-sm leading-relaxed text-gray-600">
          {{ subtitle() }}
        </p>
      </div>
      <div class="mt-5 flex justify-end">
        <app-button
          [label]="buttonLabel()"
          (buttonClick)="buttonClicked.emit()"
        ></app-button>
      </div>
    </div>
  `,
})
export class MenuOptionCardComponent {
  title = input.required<string>();
  subtitle = input<string>('');
  icon = input<IconDefinition | undefined>(undefined);
  buttonLabel = input<string>('');
  buttonClicked = output<void>();
}
