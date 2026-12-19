import {
  Component,
  computed,
  effect,
  ElementRef,
  HostListener,
  inject,
  input,
  OnDestroy,
  output,
  signal,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faBarcode,
  faBell,
  faKey,
  faRightFromBracket,
  faRightToBracket,
  faUserShield,
} from '@fortawesome/free-solid-svg-icons';
import { AppConfigurationService } from 'core/services';
import { NavbarButton } from 'core/models';

interface RecolhaNotificacao {
  maxId: number;
  username: string;
  insignia: string;
  loja: string;
  semana: string;
  count: number;
  lastAt: string;
}

const LAST_SEEN_KEY = 'promoscanner_last_seen_recolha_id';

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
          <img
            src="assets/logos/levelsource.png"
            alt="Levelsource"
            class="h-9 object-contain"
          />
          <span>{{ 'app.title' | translate }}</span>
        </a>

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
            <!-- Caixa de Notificações -->
            <div class="relative">
              <button
                type="button"
                (click)="toggleNotifications()"
                title="Últimas submissões"
                class="relative flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-white/20"
              >
                <fa-icon [icon]="faBell" class="text-sm"></fa-icon>
                @if (unreadCount() > 0) {
                  <span
                    class="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow"
                  >
                    {{ unreadCount() > 99 ? '99+' : unreadCount() }}
                  </span>
                }
              </button>

              @if (notificationsOpen()) {
                <div
                  class="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-800 shadow-2xl"
                >
                  <div
                    class="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-2.5"
                  >
                    <span class="text-xs font-bold uppercase tracking-wide text-gray-700">
                      Últimas Submissões
                    </span>
                    <a
                      routerLink="/operations/cabaz-recolha"
                      (click)="notificationsOpen.set(false)"
                      class="text-xs font-semibold text-primary-700 hover:underline"
                    >
                      Ver todas
                    </a>
                  </div>

                  <div class="max-h-80 divide-y divide-gray-100 overflow-y-auto">
                    @if (notifications().length === 0) {
                      <p class="px-4 py-6 text-center text-xs text-gray-400">
                        Sem submissões recentes.
                      </p>
                    } @else {
                      @for (n of notifications(); track n.maxId) {
                        <a
                          [routerLink]="['/operations/cabaz-recolha']"
                          [queryParams]="notificationQueryParams(n)"
                          (click)="notificationsOpen.set(false)"
                          class="block px-4 py-2.5 transition hover:bg-primary-50/50"
                        >
                          <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-bold text-gray-900">
                              {{ n.username }} · {{ n.insignia }}
                              {{ n.loja ? '— ' + n.loja : '' }}
                            </span>
                            <span
                              class="shrink-0 rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold text-primary-800"
                            >
                              {{ n.count }} art.
                            </span>
                          </div>
                          <div class="mt-0.5 flex items-center justify-between text-[11px] text-gray-500">
                            <span>Sem. {{ n.semana }}</span>
                            <span>{{ formatTime(n.lastAt) }}</span>
                          </div>
                        </a>
                      }
                    }
                  </div>
                </div>
              }
            </div>

            <div
              class="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs"
            >
              <fa-icon [icon]="faUserShield"></fa-icon>
              <span class="font-semibold">{{ displayName() }}</span>
            </div>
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
              class="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-primary-700 shadow-sm transition hover:bg-primary-50"
            >
              <fa-icon [icon]="faRightToBracket"></fa-icon>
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
export class NavbarComponent implements OnDestroy {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);
  private elRef = inject(ElementRef);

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
  protected faBell = faBell;
  protected faKey = faKey;
  protected faUserShield = faUserShield;
  protected faRightFromBracket = faRightFromBracket;
  protected faRightToBracket = faRightToBracket;

  protected notificationsOpen = signal(false);
  protected notifications = signal<RecolhaNotificacao[]>([]);
  protected lastSeenId = signal<number>(this.readLastSeenId());

  protected unreadCount = computed(() => {
    const seen = this.lastSeenId();
    if (!seen) return 0;
    return this.notifications().filter((n) => n.maxId > seen).length;
  });

  private pollTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      if (this.isLoggedIn()) {
        this.fetchNotifications();
        if (!this.pollTimer) {
          this.pollTimer = setInterval(() => this.fetchNotifications(), 15000);
        }
      } else if (this.pollTimer) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
    });
  }

  ngOnDestroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (
      this.notificationsOpen() &&
      !this.elRef.nativeElement.contains(event.target)
    ) {
      this.notificationsOpen.set(false);
    }
  }

  protected toggleNotifications(): void {
    const opening = !this.notificationsOpen();
    this.notificationsOpen.set(opening);
    if (opening) {
      this.markAllRead();
      this.fetchNotifications();
    }
  }

  protected notificationQueryParams(n: RecolhaNotificacao): Record<string, string> {
    const params: Record<string, string> = {};
    if (n.semana) params['semana'] = n.semana;
    if (n.username) params['shopper'] = n.username;
    if (n.insignia) params['insignia'] = n.insignia;
    if (n.loja) params['loja'] = n.loja;
    const day = n.lastAt ? String(n.lastAt).slice(0, 10) : '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(day)) params['data'] = day;
    return params;
  }

  protected formatTime(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 16).replace('T', ' ');
    return d.toLocaleString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  private fetchNotifications(): void {
    const apiUrl = this.appConfig.appConfiguration?.apiUrl;
    if (!apiUrl) return;
    this.http
      .get<RecolhaNotificacao[]>(`${apiUrl}/backoffice/notificacoes-recolhas`)
      .subscribe({
        next: (list) => {
          this.notifications.set(list ?? []);
          if (!this.lastSeenId() && list && list.length > 0) {
            this.saveLastSeenId(Math.max(...list.map((n) => n.maxId)));
          }
        },
        error: () => {
          // Silencioso no polling de background
        },
      });
  }

  private markAllRead(): void {
    const list = this.notifications();
    if (list.length > 0) {
      this.saveLastSeenId(Math.max(...list.map((n) => n.maxId)));
    }
  }

  private readLastSeenId(): number {
    try {
      return Number(window.localStorage.getItem(LAST_SEEN_KEY) || '0') || 0;
    } catch {
      return 0;
    }
  }

  private saveLastSeenId(id: number): void {
    this.lastSeenId.set(id);
    try {
      window.localStorage.setItem(LAST_SEEN_KEY, String(id));
    } catch {
      // ignore
    }
  }
}
