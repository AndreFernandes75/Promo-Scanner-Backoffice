import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faChevronLeft,
  faChevronRight,
} from '@fortawesome/free-solid-svg-icons';
import { SidebarButton } from 'core/models';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslateModule, FontAwesomeModule],
  template: `
    <aside
      class="flex h-full flex-col justify-between border-r border-gray-200 bg-white transition-all duration-200"
      [class]="isExpanded() ? 'w-56' : 'w-16'"
    >
      <div class="flex flex-col gap-1 p-2.5">
        @if (isLoggedIn()) {
          @for (btn of buttonsList(); track btn.route) {
            <a
              [routerLink]="'/' + btn.route"
              routerLinkActive="bg-primary-50 text-primary-700 font-semibold border-l-4 border-primary-500"
              [routerLinkActiveOptions]="{ exact: btn.exactRouteMatch }"
              [title]="btn.label | translate"
              class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-700 transition hover:bg-gray-100"
            >
              <fa-icon
                [icon]="btn.icon"
                class="w-5 flex-shrink-0 text-center text-base text-primary-600"
              ></fa-icon>
              @if (isExpanded()) {
                <span class="truncate">{{ btn.label | translate }}</span>
              }
            </a>
          }
        }
      </div>

      <div class="border-t border-gray-100 p-2">
        <button
          type="button"
          (click)="toggleExpanded.emit()"
          class="flex w-full items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-800"
        >
          <fa-icon
            [icon]="isExpanded() ? faChevronLeft : faChevronRight"
          ></fa-icon>
          @if (isExpanded()) {
            <span>{{ 'sidebar.collapse' | translate }}</span>
          }
        </button>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  isExpanded = input<boolean>(true);
  buttonsList = input<SidebarButton[]>([]);
  isLoggedIn = input<boolean>(false);
  toggleExpanded = output<void>();

  protected faChevronLeft = faChevronLeft;
  protected faChevronRight = faChevronRight;
}
