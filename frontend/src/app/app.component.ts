import { Component, computed, inject, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { filter } from 'rxjs';
import {
  AppConfigurationService,
  AppStateService,
  AuthService,
  NavbarButtonsList,
  RoleMappingService,
  SNACKBAR_DURATION_DEFAULT,
  sidebarButtonsList,
  SnackbarService,
} from 'core';
import {
  ConfirmationDialogComponent,
  FooterComponent,
  NavbarComponent,
  SidebarComponent,
  SnackbarComponent,
} from 'shared';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    NavbarComponent,
    SidebarComponent,
    FooterComponent,
    SnackbarComponent,
    ConfirmationDialogComponent,
    TranslateModule,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit {
  private translateService = inject(TranslateService);
  private authService = inject(AuthService);
  private appStateService = inject(AppStateService);
  private appConfigService = inject(AppConfigurationService);
  private snackbarService = inject(SnackbarService);
  private roleMappingService = inject(RoleMappingService);
  private router = inject(Router);

  protected sidebarExpanded = true;
  protected isStandaloneReport = false;

  protected currentLanguage = 'pt';

  protected sidebarButtons = computed(() => {
    const context = this.appStateService.context();
    const list = sidebarButtonsList[context] ?? sidebarButtonsList['dashboard'];
    return list.filter((btn) => this.roleMappingService.userHasRole(btn.role));
  });

  protected navbarButtons = computed(() => {
    if (!this.authService.isLoggedIn) {
      return [];
    }
    return NavbarButtonsList.filter((button) =>
      button.role.some((role) => this.roleMappingService.userHasRole(role)),
    );
  });

  ngOnInit(): void {
    const savedLang = this.appStateService.getItemValueFromLocalStorage('lang');
    const savedSidebar =
      this.appStateService.getItemValueFromLocalStorage('sidebarExpanded');

    this.currentLanguage = savedLang ?? 'pt';
    this.translateService.use(this.currentLanguage);

    if (savedSidebar !== null) {
      this.sidebarExpanded = savedSidebar === 'true';
    }

    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((event) => {
        this.isStandaloneReport = event.urlAfterRedirects.startsWith('/ver');
        if (event.urlAfterRedirects.startsWith('/operations')) {
          this.appStateService.setContext('operations');
        } else if (event.urlAfterRedirects.startsWith('/drive')) {
          this.appStateService.setContext('drive');
        } else {
          this.appStateService.setContext('dashboard');
        }
      });
  }

  protected login(): void {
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
    this.snackbarService
      .info('Modo Demo Ativo', 'Sessão de Administrador (Demo) iniciada.')
      .during(SNACKBAR_DURATION_DEFAULT)
      .show();
  }

  protected logout(): void {
    this.authService.logout()?.finally(() => {
      this.router.navigate(['/dashboard']);
    });
  }

  protected viewProfile(): void {
    this.authService.redirectToUserProfile();
  }

  protected switchLanguage(lang: string): void {
    this.currentLanguage = lang;
    this.translateService.use(lang);
    this.appStateService.writeToLocalStorage({ key: 'lang', value: lang });
  }

  protected toggleSidebarExpansion(): void {
    this.sidebarExpanded = !this.sidebarExpanded;
    this.appStateService.writeToLocalStorage({
      key: 'sidebarExpanded',
      value: `${this.sidebarExpanded}`,
    });
  }

  get isLoggedIn(): boolean {
    return this.authService.isLoggedIn;
  }

  get displayName(): string {
    return this.authService.displayName;
  }

  get userRoles(): string[] {
    return this.authService.getUserRoles;
  }

  get isDemoSession(): boolean {
    return this.authService.isDemoSession;
  }

  get enableDevDemoLogin(): boolean {
    return this.authService.enableDevDemoLogin;
  }

  get isMockMode(): boolean {
    return this.appConfigService.appConfiguration?.useMockData ?? true;
  }
}
