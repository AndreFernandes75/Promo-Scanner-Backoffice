import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';
import { AuthService } from 'core/services/auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const appConfigService = inject(AppConfigurationService);
  const authService = inject(AuthService);

  const apiUrl = appConfigService.appConfiguration?.apiUrl;
  const token = authService.user?.access_token;

  if (apiUrl && token && req.url.startsWith(apiUrl)) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
    return next(authReq);
  }

  return next(req);
};
