import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, take } from 'rxjs';
import { AppConfiguration } from 'core/models';

@Injectable({ providedIn: 'root' })
export class AppConfigurationService {
  private http = inject(HttpClient);
  private config = signal<AppConfiguration | undefined>(undefined);

  async loadConfig(): Promise<void> {
    const config = await firstValueFrom(
      this.http.get<AppConfiguration>('config/config.json').pipe(take(1)),
    );
    this.config.set(config);
  }

  get appConfiguration(): AppConfiguration | undefined {
    return this.config();
  }
}
