import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpHeaders } from '@angular/common/http';
import {
  User,
  UserManager,
  UserManagerSettings,
  WebStorageStateStore,
} from 'oidc-client-ts';
import { parseJwt } from 'core/utils';
import { AppConfiguration } from 'core/models';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';

const DEMO_SESSION_KEY = 'promoscanner_backoffice_demo_user';

interface DemoUserSession {
  username: string;
  name: string;
  email: string;
  roles: string[];
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private appConfigurationService = inject(AppConfigurationService);

  private currentUser = signal<User | undefined>(undefined);
  private demoUser = signal<DemoUserSession | undefined>(this.loadDemoUser());

  private get appSettings(): AppConfiguration | undefined {
    return this.appConfigurationService.appConfiguration;
  }

  private userManager = computed(() => {
    const appSettings = this.appSettings;
    if (!appSettings) {
      return undefined;
    }
    const hasWebCrypto =
      typeof window !== 'undefined' &&
      Boolean(window.isSecureContext && window.crypto?.subtle);
    const settings: UserManagerSettings = {
      ...appSettings.keycloak.auth,
      disablePKCE: !hasWebCrypto,
      userStore: new WebStorageStateStore({
        store: window.localStorage,
      }),
    };
    return new UserManager(settings);
  });

  constructor() {
    this.getUser()
      ?.then((user) => {
        if (user) {
          if (user.expired) {
            this.startSilentLogin();
          } else {
            this.currentUser.set(user);
          }
        } else {
          this.userManager()?.removeUser();
          this.currentUser.set(undefined);
        }
      })
      .catch(() => {
        // Keycloak may be offline during local mock exploration
      });

    this.userManager()?.events.addUserLoaded((user) => {
      this.currentUser.set(user ?? undefined);
    });

    this.userManager()?.events.addAccessTokenExpired(() => {
      this.startSilentLogin();
    });
  }

  private loadDemoUser(): DemoUserSession | undefined {
    try {
      const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
      return raw ? (JSON.parse(raw) as DemoUserSession) : undefined;
    } catch {
      return undefined;
    }
  }

  public loginDemo(role: 'admin' | 'operator' | 'viewer' = 'admin'): void {
    if (!this.appSettings?.enableDevDemoLogin) {
      return;
    }
    const roleMap: Record<string, string[]> = {
      admin: ['admin', 'operator', 'viewer'],
      operator: ['operator', 'viewer'],
      viewer: ['viewer'],
    };
    const session: DemoUserSession = {
      username: role === 'admin' ? 'admin.demo' : `${role}.demo`,
      name:
        role === 'admin'
          ? 'Administrador (Demo)'
          : role === 'operator'
            ? 'Cliente Pingo Doce (Demo)'
            : 'Consulta (Demo)',
      email: `${role}@promoscanner.local`,
      roles: roleMap[role],
    };
    window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    this.demoUser.set(session);
  }

  public getUser(): Promise<User | null> | undefined {
    return this.userManager()?.getUser();
  }

  public login(locale?: string): Promise<void> | undefined {
    const uiLocale =
      locale || window.localStorage.getItem('lang') || 'pt';
    return this.userManager()?.signinRedirect({
      extraQueryParams: {
        ui_locales: uiLocale,
      },
    });
  }

  public logout(): Promise<void> | undefined {
    if (this.demoUser()) {
      window.localStorage.removeItem(DEMO_SESSION_KEY);
      this.demoUser.set(undefined);
      return Promise.resolve();
    }
    return this.userManager()?.signoutRedirect();
  }

  private startSilentLogin(): void {
    const userManager = this.userManager();
    if (!userManager) {
      return;
    }
    userManager
      .signinSilent()
      .then((user) => {
        this.currentUser.set(user ?? undefined);
      })
      .catch(() => {
        this.currentUser.set(undefined);
      });
  }

  public silentSignInCallback(): Promise<void> | undefined {
    return this.userManager()?.signinSilentCallback();
  }

  public signinCallback(): Promise<User> | undefined {
    return this.userManager()?.signinRedirectCallback();
  }

  public redirectToUserProfile(): void {
    const url = this.appSettings?.keycloak.account;
    if (url) {
      window.open(url, '_blank');
    }
  }

  public get getUserRoles(): string[] {
    if (this.demoUser()) {
      return this.demoUser()!.roles;
    }
    const realmAccess = this.getUserRealmAccessRoles();
    const resourceAccess = this.getUserResourceAccessRoles();
    return Array.from(new Set(realmAccess.concat(resourceAccess)));
  }

  private getUserResourceAccessRoles(): string[] {
    const accessToken = this.currentUser()?.access_token;
    const client = this.appSettings?.keycloak.auth.client_id;
    if (accessToken && client) {
      const parsedToken = parseJwt(accessToken);
      if (parsedToken?.resource_access) {
        return parsedToken.resource_access[client]?.roles ?? [];
      }
    }
    return [];
  }

  private getUserRealmAccessRoles(): string[] {
    const accessToken = this.currentUser()?.access_token;
    if (accessToken) {
      const parsedToken = parseJwt(accessToken);
      return parsedToken?.realm_access?.roles ?? [];
    }
    return [];
  }

  public getAuthHeaders(): HttpHeaders {
    const token = this.currentUser()?.access_token;
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }

  get isLoggedIn(): boolean {
    return (
      (this.currentUser() !== undefined && !this.currentUser()?.expired) ||
      this.demoUser() !== undefined
    );
  }

  get isDemoSession(): boolean {
    return this.demoUser() !== undefined && this.currentUser() === undefined;
  }

  get user(): User | undefined {
    return this.currentUser();
  }

  set user(user: User | undefined) {
    this.currentUser.set(user);
  }

  get displayName(): string {
    const oidcProfile = this.currentUser()?.profile;
    if (oidcProfile) {
      return (
        (oidcProfile['name'] as string) ||
        (oidcProfile['preferred_username'] as string) ||
        (oidcProfile['email'] as string) ||
        'Utilizador'
      );
    }
    return this.demoUser()?.name ?? '';
  }

  get enableDevDemoLogin(): boolean {
    return this.appSettings?.enableDevDemoLogin ?? false;
  }
}
