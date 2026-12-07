import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faArrowUpRightFromSquare,
  faCloudArrowUp,
  faDownload,
  faFile,
  faFileCsv,
  faFileExcel,
  faFileImage,
  faFilePdf,
  faFolder,
  faFolderPlus,
  faRotate,
  faTrashCan,
  IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import {
  ConfirmationDialogService,
  DriveEntry,
  DriveService,
  RoleMappingService,
  SNACKBAR_DURATION_DEFAULT,
  SnackbarService,
} from 'core';
import {
  ButtonComponent,
  DialogWindowComponent,
  LoadingIndicatorComponent,
  TextInputComponent,
} from 'shared';

interface Breadcrumb {
  label: string;
  prefix: string;
}

@Component({
  selector: 'app-drive-layout',
  standalone: true,
  imports: [
    FormsModule,
    TranslateModule,
    FontAwesomeModule,
    ButtonComponent,
    DialogWindowComponent,
    LoadingIndicatorComponent,
    TextInputComponent,
  ],
  templateUrl: './drive-layout.component.html',
})
export class DriveLayoutComponent implements OnInit {
  private driveService = inject(DriveService);
  private confirmationDialog = inject(ConfirmationDialogService);
  private snackbar = inject(SnackbarService);
  private translate = inject(TranslateService);
  private roleMapping = inject(RoleMappingService);

  protected faFolder = faFolder;
  protected faFolderPlus = faFolderPlus;
  protected faCloudArrowUp = faCloudArrowUp;
  protected faDownload = faDownload;
  protected faTrashCan = faTrashCan;
  protected faRotate = faRotate;
  protected faArrowLeft = faArrowLeft;
  protected faArrowUpRightFromSquare = faArrowUpRightFromSquare;

  protected currentPrefix = signal<string>('');
  protected folders = signal<DriveEntry[]>([]);
  protected files = signal<DriveEntry[]>([]);
  protected searchTerm = signal<string>('');
  protected isLoading = signal<boolean>(false);
  protected isUploading = signal<boolean>(false);
  protected isDragging = signal<boolean>(false);
  protected loadError = signal<string | null>(null);

  protected folderModalOpen = signal<boolean>(false);
  protected newFolderName = signal<string>('');

  protected canWrite = computed(() => this.roleMapping.userHasRole('write'));
  protected canDelete = computed(() => this.roleMapping.userHasRole('delete'));

  protected bucketName = this.driveService.bucketName;
  protected consoleUrl = this.driveService.consoleUrl;
  protected driveMode = this.driveService.mode;

  protected breadcrumbs = computed<Breadcrumb[]>(() => {
    const prefix = this.currentPrefix();
    const parts = prefix.split('/').filter(Boolean);
    const crumbs: Breadcrumb[] = [];
    let acc = '';
    for (const part of parts) {
      acc += `${part}/`;
      crumbs.push({ label: part, prefix: acc });
    }
    return crumbs;
  });

  protected filteredFolders = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.folders();
    return this.folders().filter((f) => f.name.toLowerCase().includes(term));
  });

  protected filteredFiles = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.files();
    return this.files().filter((f) => f.name.toLowerCase().includes(term));
  });

  ngOnInit(): void {
    this.loadCurrentFolder();
  }

  protected async loadCurrentFolder(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(null);
    try {
      const result = await this.driveService.list(this.currentPrefix());
      this.folders.set(result.folders);
      this.files.set(result.files);
    } catch (err: any) {
      const msg =
        err?.message || this.translate.instant('drive.messages.loadError');
      this.loadError.set(msg);
      this.snackbar
        .danger(
          this.translate.instant('drive.messages.errorTitle'),
          this.translate.instant('drive.messages.loadError'),
        )
        .during(5000)
        .show();
    } finally {
      this.isLoading.set(false);
    }
  }

  protected navigateToPrefix(prefix: string): void {
    this.currentPrefix.set(prefix);
    this.searchTerm.set('');
    this.loadCurrentFolder();
  }

  protected goUp(): void {
    const parts = this.currentPrefix().split('/').filter(Boolean);
    parts.pop();
    const parent = parts.length > 0 ? `${parts.join('/')}/` : '';
    this.navigateToPrefix(parent);
  }

  protected openNewFolderModal(): void {
    this.newFolderName.set('');
    this.folderModalOpen.set(true);
  }

  protected async createFolder(): Promise<void> {
    const name = this.newFolderName().trim();
    if (!name) return;
    try {
      await this.driveService.createFolder(this.currentPrefix(), name);
      this.folderModalOpen.set(false);
      this.snackbar
        .success(
          this.translate.instant('drive.modal.newFolderTitle'),
          this.translate.instant('drive.messages.folderCreated'),
        )
        .during(SNACKBAR_DURATION_DEFAULT)
        .show();
      await this.loadCurrentFolder();
    } catch (err: any) {
      this.snackbar
        .danger(
          this.translate.instant('drive.messages.errorTitle'),
          err?.message || 'Erro ao criar pasta',
        )
        .during(4000)
        .show();
    }
  }

  protected onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const selected = Array.from(input.files);
      input.value = '';
      this.handleUpload(selected);
    }
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.canWrite()) {
      this.isDragging.set(true);
    }
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    if (!this.canWrite()) return;

    const dropped = event.dataTransfer?.files;
    if (dropped && dropped.length > 0) {
      this.handleUpload(Array.from(dropped));
    }
  }

  private async handleUpload(files: File[]): Promise<void> {
    this.isUploading.set(true);
    try {
      await this.driveService.uploadFiles(this.currentPrefix(), files);
      this.snackbar
        .success(
          this.translate.instant('drive.uploadFiles'),
          `${files.length} — ${this.translate.instant('drive.messages.uploaded')}`,
        )
        .during(SNACKBAR_DURATION_DEFAULT)
        .show();
      await this.loadCurrentFolder();
    } catch (err: any) {
      this.snackbar
        .danger(
          this.translate.instant('drive.messages.errorTitle'),
          err?.message || 'Erro ao enviar ficheiro',
        )
        .during(5000)
        .show();
    } finally {
      this.isUploading.set(false);
    }
  }

  protected async download(entry: DriveEntry): Promise<void> {
    try {
      await this.driveService.downloadFile(entry);
    } catch (err: any) {
      this.snackbar
        .danger(
          this.translate.instant('drive.messages.errorTitle'),
          err?.message || 'Erro ao transferir ficheiro',
        )
        .during(4000)
        .show();
    }
  }

  protected async deleteEntry(entry: DriveEntry, event?: Event): Promise<void> {
    event?.stopPropagation();
    const confirmed = await this.confirmationDialog.confirm({
      titleKey: 'drive.confirmDelete.title',
      messageKey: 'drive.confirmDelete.message',
      messageParams: { label: entry.key },
      confirmLabelKey: 'drive.confirmDelete.confirm',
      cancelLabelKey: 'drive.confirmDelete.cancel',
      isDangerousConfirm: true,
    });
    if (!confirmed) return;

    try {
      await this.driveService.deleteEntry(entry);
      this.snackbar
        .success(
          this.translate.instant('snackbar.deleted.title'),
          this.translate.instant('drive.messages.deleted'),
        )
        .during(SNACKBAR_DURATION_DEFAULT)
        .show();
      await this.loadCurrentFolder();
    } catch (err: any) {
      this.snackbar
        .danger(
          this.translate.instant('drive.messages.errorTitle'),
          err?.message || 'Erro ao eliminar no MinIO',
        )
        .during(4000)
        .show();
    }
  }

  protected openMinioConsole(): void {
    window.open(this.consoleUrl, '_blank');
  }

  protected getFileIcon(name: string): IconDefinition {
    const lower = name.toLowerCase();
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) return faFileExcel;
    if (lower.endsWith('.csv')) return faFileCsv;
    if (lower.endsWith('.pdf')) return faFilePdf;
    if (
      lower.endsWith('.png') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.webp')
    ) {
      return faFileImage;
    }
    return faFile;
  }

  protected formatSize(bytes: number): string {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let val = bytes;
    let idx = 0;
    while (val >= 1024 && idx < units.length - 1) {
      val /= 1024;
      idx++;
    }
    return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
  }

  protected formatDate(iso: string | null): string {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleString('pt-PT', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  }
}
