import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'core/services';

@Component({
  selector: 'app-auth-callback',
  standalone: true,
  imports: [],
  template: `
    <div class="flex h-full items-center justify-center p-8 text-primary-700">
      <div class="text-center">
        <div
          class="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"
        ></div>
        <p class="text-sm font-medium">A autenticar com Keycloak...</p>
      </div>
    </div>
  `,
})
export class AuthCallbackComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.authService
      .signinCallback()
      ?.finally(() => {
        this.authService.getUser()?.then((user) => {
          if (user) {
            this.authService.user = user;
          }
          this.router.navigate(['/dashboard']);
        });
      });
  }
}
