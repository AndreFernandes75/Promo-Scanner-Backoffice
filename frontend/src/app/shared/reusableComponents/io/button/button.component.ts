import { Component, input, output } from '@angular/core';
import {
  FontAwesomeModule,
  IconDefinition,
} from '@fortawesome/angular-fontawesome';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [FontAwesomeModule],
  template: `
    <button
      [type]="type()"
      [disabled]="disabled()"
      [title]="tooltip()"
      (click)="buttonClick.emit()"
      class="inline-flex items-center justify-center gap-2 font-medium transition focus:outline-none focus:ring-2 focus:ring-primary-400 disabled:cursor-not-allowed disabled:opacity-50"
      [class]="computedClasses()"
    >
      @if (leftIcon()) {
        <fa-icon [icon]="leftIcon()!" [class]="iconClass()"></fa-icon>
      }
      @if (!noLabel() && label()) {
        <span [class]="labelClass()">{{ label() }}</span>
      }
    </button>
  `,
})
export class ButtonComponent {
  label = input<string>('');
  type = input<'button' | 'submit'>('button');
  disabled = input<boolean>(false);
  isSecondary = input<boolean>(false);
  isDanger = input<boolean>(false);
  isTransparent = input<boolean>(false);
  noLabel = input<boolean>(false);
  leftIcon = input<IconDefinition | undefined>(undefined);
  iconClass = input<string>('');
  labelClass = input<string>('');
  paddingClasses = input<string>('px-3.5 py-2');
  borderClasses = input<string>('rounded-lg');
  tooltip = input<string>('');

  buttonClick = output<void>();

  protected computedClasses(): string {
    const base = `${this.paddingClasses()} ${this.borderClasses()} text-sm`;
    if (this.isTransparent()) {
      return `${base} bg-transparent hover:bg-black/5`;
    }
    if (this.isDanger()) {
      return `${base} bg-red-600 text-white hover:bg-red-700 shadow-sm`;
    }
    if (this.isSecondary()) {
      return `${base} bg-white text-primary-700 border border-primary-300 hover:bg-primary-50 shadow-sm`;
    }
    return `${base} bg-primary-500 text-white hover:bg-primary-600 shadow-sm`;
  }
}
