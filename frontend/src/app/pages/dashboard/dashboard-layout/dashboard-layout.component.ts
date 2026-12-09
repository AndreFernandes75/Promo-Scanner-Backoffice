import { Component, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faBarcode,
  faBasketShopping,
  faDatabase,
  faKey,
  faRotateLeft,
  faScaleBalanced,
  faStore,
  faUserShield,
} from '@fortawesome/free-solid-svg-icons';
import {
  AppConfigurationService,
  ArtigoConcorrenciaService,
  AuthService,
  CabazRecolhaService,
  CabazSemanalService,
  LojaInsigniaService,
  SNACKBAR_DURATION_DEFAULT,
  SnackbarService,
} from 'core';
import { ButtonComponent } from 'shared';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [TranslateModule, FontAwesomeModule, ButtonComponent],
  template: `
    <div class="mx-auto max-w-6xl p-8">
      <div class="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 class="text-3xl font-bold text-primary-700">
            {{ 'dashboard.title' | translate }}
          </h1>
          <p class="mt-2 max-w-2xl text-sm text-gray-600">
            {{ 'dashboard.subtitle' | translate }}
          </p>
        </div>

        @if (isLoggedIn) {
          <div class="flex items-center gap-2">
            <app-button
              [leftIcon]="faDatabase"
              [label]="'dashboard.goToTables' | translate"
              (buttonClick)="navigate('/operations')"
            ></app-button>
          </div>
        }
      </div>

      @if (!isLoggedIn) {
        <div
          class="mb-8 rounded-2xl border border-primary-200 bg-gradient-to-br from-white via-primary-50/60 to-primary-100/50 p-6 shadow-sm"
        >
          <div class="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-primary-200/70 pb-4">
            <div class="flex items-center gap-4">
              <img
                src="assets/logos/levelsource.png"
                alt="Levelsource"
                class="h-11 object-contain"
              />
              <span class="h-8 w-px bg-primary-200"></span>
              <img
                src="assets/logos/pingo_doce.png"
                alt="Pingo Doce"
                class="h-10 rounded object-contain"
              />
            </div>
            <span class="rounded-full bg-white px-3 py-1 text-xs font-semibold text-primary-700 shadow-sm">
              Portal Comercial
            </span>
          </div>

          <div class="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <div class="flex items-start gap-4">
              <div
                class="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary-500 text-white"
              >
                <fa-icon [icon]="faUserShield" class="text-xl"></fa-icon>
              </div>
              <div>
                <h2 class="text-lg font-bold text-primary-900">
                  {{ 'dashboard.loginBannerTitle' | translate }}
                </h2>
                <p class="mt-1 text-sm text-primary-800">
                  {{ 'dashboard.loginBannerText' | translate }}
                </p>
              </div>
            </div>
            <div class="flex flex-shrink-0 gap-2">
              <app-button
                [leftIcon]="faKey"
                [label]="'navbar.auth.loginKeycloak' | translate"
                (buttonClick)="loginKeycloak()"
              ></app-button>
              @if (enableDevDemoLogin) {
                <app-button
                  [isSecondary]="true"
                  [label]="'navbar.auth.demoAdmin' | translate"
                  (buttonClick)="loginDemo()"
                ></app-button>
              }
            </div>
          </div>
        </div>
      }

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        @for (card of kpiCards(); track card.route) {
          <div
            class="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-primary-400 hover:shadow-md"
          >
            <div class="flex items-center justify-between">
              <div
                class="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-50 text-primary-600"
              >
                <fa-icon [icon]="card.icon" class="text-lg"></fa-icon>
              </div>
              <span class="text-3xl font-extrabold text-primary-700">
                {{ card.count }}
              </span>
            </div>
            <div class="mt-4">
              <div class="text-sm font-semibold text-gray-800">
                {{ card.labelKey | translate }}
              </div>
              <button
                type="button"
                (click)="navigate(card.route)"
                class="mt-3 text-xs font-semibold text-primary-600 hover:text-primary-800 hover:underline"
              >
                {{ 'dashboard.openTable' | translate }} →
              </button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class DashboardLayoutComponent {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);
  private router = inject(Router);
  private authService = inject(AuthService);
  private snackbarService = inject(SnackbarService);
  private translateService = inject(TranslateService);
  private recolhaService = inject(CabazRecolhaService);
  private cabazService = inject(CabazSemanalService);
  private concorrenciaService = inject(ArtigoConcorrenciaService);
  private lojaService = inject(LojaInsigniaService);

  protected faDatabase = faDatabase;
  protected faRotateLeft = faRotateLeft;
  protected faKey = faKey;
  protected faUserShield = faUserShield;

  private summaryCounts = signal<{
    recolhas: number;
    cabaz: number;
    concorrencia: number;
    lojas: number;
  } | null>(null);
  private loadedSummary = false;

  constructor() {
    effect(() => {
      const apiUrl = this.appConfig.appConfiguration?.apiUrl;
      if (apiUrl && this.isLoggedIn && !this.loadedSummary) {
        this.loadedSummary = true;
        this.http
          .get<{
            recolhas: number;
            cabaz: number;
            concorrencia: number;
            lojas: number;
          }>(`${apiUrl}/backoffice/summary`)
          .subscribe({
            next: (s) => this.summaryCounts.set(s),
            error: () => {
              this.loadedSummary = false;
            },
          });
      }
    });
  }

  protected kpiCards = computed(() => {
    const s = this.summaryCounts();
    return [
      {
        labelKey: 'dashboard.cards.recolhas',
        count: s ? s.recolhas : this.recolhaService.items().length,
        icon: faBarcode,
        route: '/operations/cabaz-recolha',
      },
      {
        labelKey: 'dashboard.cards.cabaz',
        count: s ? s.cabaz : this.cabazService.items().length,
        icon: faBasketShopping,
        route: '/operations/cabaz-semanal',
      },
      {
        labelKey: 'dashboard.cards.concorrencia',
        count: s ? s.concorrencia : this.concorrenciaService.items().length,
        icon: faScaleBalanced,
        route: '/operations/artigos-concorrencia',
      },
      {
        labelKey: 'dashboard.cards.lojas',
        count: s ? s.lojas : this.lojaService.items().length,
        icon: faStore,
        route: '/operations/lojas-insignias',
      },
    ];
  });

  get isLoggedIn(): boolean {
    return this.authService.isLoggedIn;
  }

  get enableDevDemoLogin(): boolean {
    return this.authService.enableDevDemoLogin;
  }

  protected navigate(route: string): void {
    this.router.navigate([route]);
  }

  protected loginKeycloak(): void {
    this.authService.login()?.catch(() => {
      this.snackbarService
        .warning(
          this.translateService.instant('snackbar.keycloakError.title'),
          this.translateService.instant('snackbar.keycloakError.message'),
        )
        .during(6000)
        .show();
    });
  }

  protected loginDemo(): void {
    this.authService.loginDemo('admin');
  }

  protected resetMockData(): void {
    this.recolhaService.resetMockData();
    this.cabazService.resetMockData();
    this.concorrenciaService.resetMockData();
    this.lojaService.resetMockData();
    this.snackbarService
      .success(
        this.translateService.instant('snackbar.resetMock.title'),
        this.translateService.instant('snackbar.resetMock.message'),
      )
      .during(SNACKBAR_DURATION_DEFAULT)
      .show();
  }
}
