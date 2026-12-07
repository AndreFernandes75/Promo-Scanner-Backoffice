import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-indicator',
  standalone: true,
  template: `
    <div class="flex flex-col items-center justify-center py-12 text-primary-700">
      <div
        class="h-10 w-10 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"
      ></div>
      @if (label()) {
        <p class="mt-3 text-sm font-medium text-gray-600">{{ label() }}</p>
      }
    </div>
  `,
})
export class LoadingIndicatorComponent {
  label = input<string>('');
}
