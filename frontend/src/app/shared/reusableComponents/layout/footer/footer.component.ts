import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [TranslateModule],
  template: `
    <div
      class="flex h-9 items-center justify-between border-t border-gray-200 bg-white px-5 text-xs text-gray-500"
    >
      <span>{{ 'app.footer' | translate }}</span>
      <span>Keycloak OIDC · Angular 22</span>
    </div>
  `,
})
export class FooterComponent {}
