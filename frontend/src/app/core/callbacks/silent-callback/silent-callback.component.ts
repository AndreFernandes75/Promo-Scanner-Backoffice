import { Component, inject, OnInit } from '@angular/core';
import { AuthService } from 'core/services';

@Component({
  selector: 'app-silent-callback',
  standalone: true,
  imports: [],
  template: '',
})
export class SilentCallbackComponent implements OnInit {
  private readonly authService = inject(AuthService);

  ngOnInit(): void {
    this.authService.silentSignInCallback();
  }
}
