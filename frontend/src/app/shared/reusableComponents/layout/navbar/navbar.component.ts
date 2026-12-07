import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faBarcode,
  faKey,
  faRightFromBracket,
  faRightToBracket,
  faUserShield,
} from '@fortawesome/free-solid-svg-icons';
import { NavbarButton } from 'core/models';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslateModule, FontAwesomeModule],
  template: `
    <nav
      class="flex h-16 items-center justify-between bg-primary-500 px-5 text-white shadow-md"
    >
      <div class="flex items-center gap-6">
        <a
          routerLink="/dashboard"
          class="flex items-center gap-2.5 text-lg font-bold tracking-tight"
        >
          <span
            class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15"
          >
            <fa-icon [icon]="faBarcode"></fa-icon>
          </span>
          <span>{{ 'app.title' | translate }}</span>
        </a>

        @if (isMockMode()) {
          <span
            class="hidden rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-100 ring-1 ring-amber-300/40 md:inline-block"
          >
            {{ 'app.mockBadge' | translate }}
          </span>
        }

        <div class="ml-2 flex items-center gap-1">
          @for (btn of buttons(); track btn.route) {
            <a
              [routerLink]="'/' + btn.route"
              routerLinkActive="bg-white/20 font-semibold"
              [routerLinkActiveOptions]="{ exact: btn.exactRouteMatch }"
              class="rounded-lg px-3 py-1.5 text-sm transition hover:bg-white/15"
            >
              {{ btn.label | translate }}
            </a>
          }
        </div>
      </div>

      <div class="flex items-center gap-3">
        <div class="flex overflow-hidden rounded-md border border-white/30 text-xs">
          <button
            type="button"
            (click)="languageChange.emit('pt')"
            class="px-2 py-1 font-semibold transition"
            [class]="
              currentLanguage() === 'pt'
                ? 'bg-white text-primary-700'
                : 'text-white hover:bg-white/10'
            "
          >
            PT
          </button>
          <button
            type="button"
            (click)="languageChange.emit('en')"
            class="px-2 py-1 font-semibold transition"
            [class]="
              currentLanguage() === 'en'
                ? 'bg-white text-primary-700'
                : 'text-white hover:bg-white/10'
            "
          >
            EN
          </button>
        </div>

        @if (isLoggedIn()) {
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="!isDemoSession() && profileClick.emit()"
              class="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20"
              [title]="'navbar.auth.profile' | translate"
            >
              <fa-icon [icon]="faUserShield"></fa-icon>
              <span class="font-semibold">{{ displayName() }}</span>
              <span class="rounded bg-white/20 px-1.5 py-0.5 text-[10px] uppercase">
                {{ userRoles().join(', ') }}
              </span>
            </button>
            <button
              type="button"
              (click)="logoutClick.emit()"
              class="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-red-500/80"
            >
              <fa-icon [icon]="faRightFromBracket"></fa-icon>
              <span>{{ 'navbar.auth.logout' | translate }}</span>
            </button>
          </div>
        } @else {
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="loginClick.emit()"
              class="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-primary-700 shadow-sm hover:bg-primary-50"
            >
              <fa-icon [icon]="faKey"></fa-icon>
              <span>{{ 'navbar.auth.loginKeycloak' | translate }}</span>
            </button>
            @if (enableDevDemoLogin()) {
              <button
                type="button"
                (click)="demoLoginClick.emit()"
                class="inline-flex items-center gap-1.5 rounded-lg bg-primary-700 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/30 hover:bg-primary-800"
              >
                <fa-icon [icon]="faRightToBracket"></fa-icon>
                <span>{{ 'navbar.auth.demoAdmin' | translate }}</span>
              </button>
            }
          </div>
        }
      </div>
    </nav>
  `,
})
export class NavbarComponent {
  buttons = input<NavbarButton[]>([]);
  isLoggedIn = input<boolean>(false);
  displayName = input<string>('');
  userRoles = input<string[]>([]);
  isDemoSession = input<boolean>(false);
  enableDevDemoLogin = input<boolean>(false);
  isMockMode = input<boolean>(true);
  currentLanguage = input<string>('pt');

  loginClick = output<void>();
  demoLoginClick = output<void>();
  logoutClick = output<void>();
  profileClick = output<void>();
  languageChange = output<string>();

  protected faBarcode = faBarcode;
  protected faKey = faKey;
  protected faUserShield = faUserShield;
  protected faRightFromBracket = faRightFromBracket;
  protected faRightToBracket = faRightToBracket;
}
