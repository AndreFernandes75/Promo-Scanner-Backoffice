export interface ConfirmationDialogOptions {
  titleKey: string;
  messageKey: string;
  messageParams?: Record<string, string | number>;
  confirmLabelKey: string;
  cancelLabelKey: string;
  isDangerousConfirm?: boolean;
}
