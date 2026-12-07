import {
  computed,
  effect,
  inject,
  Injectable,
  Signal,
  signal,
} from '@angular/core';
import { RoleMap } from 'core/models';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';
import { AuthService } from 'core/services/auth/auth.service';

@Injectable({
  providedIn: 'root',
})
export class RoleMappingService {
  private authService = inject(AuthService);
  private appConfigService = inject(AppConfigurationService);

  private userHasRoleMap = signal<Map<string, boolean>>(new Map());
  private roleSignalCache = new Map<string, Signal<boolean>>();

  constructor() {
    effect(() => {
      const roleMap: RoleMap =
        this.appConfigService.appConfiguration?.roleMapping ?? {};
      const isLoggedIn = this.authService.isLoggedIn;
      const userRoles = this.authService.getUserRoles;
      const newMap = new Map<string, boolean>();

      Object.keys(roleMap).forEach((productRole) => {
        const mappedRoles = roleMap[productRole] ?? [];
        const hasRole =
          mappedRoles.length === 0
            ? true
            : isLoggedIn
              ? userRoles.some((r) => mappedRoles.includes(r))
              : false;
        newMap.set(productRole, hasRole);
      });

      this.userHasRoleMap.set(newMap);
    });
  }

  public userHasRole(productRole: string): boolean {
    if (!this.roleSignalCache.has(productRole)) {
      this.roleSignalCache.set(
        productRole,
        computed(() => this.userHasRoleMap().get(productRole) ?? false),
      );
    }
    return this.roleSignalCache.get(productRole)!();
  }
}
