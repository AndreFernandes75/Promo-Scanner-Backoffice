import { Injectable, Signal, signal } from '@angular/core';
import { ConfirmationDialogOptions } from 'core/models';

@Injectable({
  providedIn: 'root',
})
export class ConfirmationDialogService {
  private dialogStateSignal = signal<ConfirmationDialogOptions | null>(null);
  private resolver?: (confirmed: boolean) => void;

  public get dialogState(): Signal<ConfirmationDialogOptions | null> {
    return this.dialogStateSignal.asReadonly();
  }

  public confirm(options: ConfirmationDialogOptions): Promise<boolean> {
    this.dialogStateSignal.set(options);
    return new Promise<boolean>((resolve) => {
      this.resolver = resolve;
    });
  }

  public resolve(confirmed: boolean): void {
    this.dialogStateSignal.set(null);
    if (this.resolver) {
      this.resolver(confirmed);
      this.resolver = undefined;
    }
  }
}
