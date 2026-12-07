import { inject, Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { SNACKBAR_DURATION_DEFAULT } from 'core/configs';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';
import { AuthService } from 'core/services/auth/auth.service';
import { SnackbarService } from 'core/services/snackbar/snackbar.service';

@Injectable({
  providedIn: 'root',
})
export class RoleAuthorizationGuard implements CanActivate {
  private authService = inject(AuthService);
  private router = inject(Router);
  private snackbarService = inject(SnackbarService);
  private translateService = inject(TranslateService);
  private appConfigService = inject(AppConfigurationService);

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const expectedProductRoles =
      (route.data['roles'] as Array<string> | undefined) ?? [];
    const roleMapping = this.appConfigService.appConfiguration?.roleMapping;
    const expectedRoles = expectedProductRoles
      .map((role) => roleMapping?.[role] ?? [])
      .flat();

    if (expectedRoles.length === 0) {
      return true;
    }

    if (!this.authService.isLoggedIn) {
      this.showUnauthorized();
      return false;
    }

    const userRoles: string[] = this.authService.getUserRoles ?? [];
    const hasAccess = userRoles.some((role) => expectedRoles.includes(role));
    if (hasAccess) {
      return true;
    }

    this.showUnauthorized();
    return false;
  }

  private showUnauthorized(): void {
    this.snackbarService
      .danger(
        this.translateService.instant('snackbar.unauthorization.error.title'),
        this.translateService.instant('snackbar.unauthorization.error.message'),
      )
      .during(SNACKBAR_DURATION_DEFAULT)
      .show();
    this.router.navigate(['/dashboard']);
  }
}
