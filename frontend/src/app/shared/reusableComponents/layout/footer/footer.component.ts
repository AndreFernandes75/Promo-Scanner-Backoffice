import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [TranslateModule],
  template: `
    <div
      class="flex h-10 items-center justify-between border-t border-gray-200 bg-white px-5 text-xs text-gray-500"
    >
      <div class="flex items-center gap-3">
        <img
          src="assets/logos/pingo_doce.png"
          alt="Pingo Doce"
          class="h-5 rounded-sm object-contain"
        />
        <span>{{ 'app.footer' | translate }}</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-[11px] text-gray-400">Powered by</span>
        <img
          src="assets/logos/levelsource.png"
          alt="Levelsource"
          class="h-5 object-contain"
        />
      </div>
    </div>
  `,
})
export class FooterComponent {}
