import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { snackbarTypes } from 'core/configs';

@Injectable({
  providedIn: 'root',
})
export class SnackbarService {
  public isSnackbarActive$ = new BehaviorSubject(false);
  public title = '';
  public message = '';

  private timerId?: ReturnType<typeof setTimeout>;

  public snackbarConfig = {
    deactivateAfter: 3500,
    snackbar: snackbarTypes['success'],
  };

  private setSnackbarOptions(type: string, title: string, message: string) {
    this.snackbarConfig.snackbar = snackbarTypes[type] ?? snackbarTypes['info'];
    const during = (time: number) => {
      this.title = title;
      this.message = message;
      this.snackbarConfig.deactivateAfter = time;

      const show = () => {
        if (this.timerId) {
          clearTimeout(this.timerId);
        }
        this.isSnackbarActive$.next(true);
        this.timerId = setTimeout(() => {
          this.isSnackbarActive$.next(false);
        }, this.snackbarConfig.deactivateAfter);
      };
      return { show };
    };
    return { during };
  }

  public close(): void {
    if (this.timerId) {
      clearTimeout(this.timerId);
    }
    this.isSnackbarActive$.next(false);
  }

  public success = (title: string, message: string) =>
    this.setSnackbarOptions('success', title, message);

  public info = (title: string, message: string) =>
    this.setSnackbarOptions('info', title, message);

  public warning = (title: string, message: string) =>
    this.setSnackbarOptions('warning', title, message);

  public danger = (title: string, message: string) =>
    this.setSnackbarOptions('danger', title, message);
}
