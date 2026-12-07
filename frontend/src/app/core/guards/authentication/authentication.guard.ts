import { inject, Injectable } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivate,
  Router,
  RouterStateSnapshot,
} from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { SNACKBAR_DURATION_DEFAULT } from 'core/configs';
import { AuthService } from 'core/services/auth/auth.service';
import { SnackbarService } from 'core/services/snackbar/snackbar.service';

@Injectable({
  providedIn: 'root',
})
export class AuthenticationGuard implements CanActivate {
  private authService = inject(AuthService);
  private router = inject(Router);
  private snackbarService = inject(SnackbarService);
  private translateService = inject(TranslateService);

  canActivate(
    _route: ActivatedRouteSnapshot,
    _state: RouterStateSnapshot,
  ): boolean {
    if (!this.authService.isLoggedIn) {
      this.snackbarService
        .danger(
          this.translateService.instant('snackbar.unauthorization.error.title'),
          this.translateService.instant(
            'snackbar.unauthorization.error.message',
          ),
        )
        .during(SNACKBAR_DURATION_DEFAULT)
        .show();
      this.router.navigate(['/dashboard']);
      return false;
    }
    return true;
  }
}
