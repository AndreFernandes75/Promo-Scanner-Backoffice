import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faArrowUpRightFromSquare,
  faChartLine,
  faClockRotateLeft,
  faCloudArrowUp,
  faDownload,
  faFile,
  faFileCsv,
  faFileExcel,
  faFileImage,
  faFilePdf,
  faFolder,
  faFolderPlus,
  faPenToSquare,
  faRotate,
  faTrashCan,
  IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import {
  AppConfigurationService,
  ConfirmationDialogService,
  DriveEntry,
  DriveService,
  RelatorioEstadoResponse,
  RelatorioPowerBiService,
  RelatorioVersaoItem,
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
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);
  private driveService = inject(DriveService);
  private relatorioService = inject(RelatorioPowerBiService);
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
  protected faChartLine = faChartLine;
  protected faClockRotateLeft = faClockRotateLeft;
  protected faPenToSquare = faPenToSquare;

  protected currentPrefix = signal<string>('');
  protected folders = signal<DriveEntry[]>([]);
  protected files = signal<DriveEntry[]>([]);
  protected searchTerm = signal<string>('');
  protected isLoading = signal<boolean>(false);
  protected isUploading = signal<boolean>(false);
  protected isDragging = signal<boolean>(false);
  protected renameModalOpen = signal<boolean>(false);
  protected renameTarget = signal<DriveEntry | null>(null);
  protected renameValue = signal<string>('');
  protected isRenaming = signal<boolean>(false);

  protected openRenameModal(entry: DriveEntry, event?: Event): void {
    event?.stopPropagation();
    this.renameTarget.set(entry);
    this.renameValue.set(entry.name);
    this.renameModalOpen.set(true);
  }

  protected async confirmRename(): Promise<void> {
    const target = this.renameTarget();
    const newName = this.renameValue().trim();
    if (!target || !newName || newName === target.name) {
      this.renameModalOpen.set(false);
      return;
    }
    this.isRenaming.set(true);
    try {
      await this.driveService.renameEntry(target, newName);
      this.renameModalOpen.set(false);
      this.snackbar
        .success('Renomeado', `Renomeado para "${newName}" com sucesso.`)
        .during(SNACKBAR_DURATION_DEFAULT)
        .show();
      await this.loadCurrentFolder();
    } catch (err: any) {
      const msg = err?.error?.error || err?.message || 'Erro ao renomear.';
      this.snackbar
        .danger('Erro', msg)
        .during(SNACKBAR_DURATION_DEFAULT)
        .show();
    } finally {
      this.isRenaming.set(false);
    }
  }
  protected loadError = signal<string | null>(null);

  protected folderModalOpen = signal<boolean>(false);
  protected newFolderName = signal<string>('');

  // Power BI publicação e histórico
  protected powerBiEstado = signal<RelatorioEstadoResponse | null>(null);
  protected powerBiLoading = signal<boolean>(false);
  protected powerBiError = signal<string | null>(null);
  protected isPublishing = signal<boolean>(false);
  protected publishModalOpen = signal<boolean>(false);
  protected publishTarget = signal<DriveEntry | null>(null);
  protected publishSemana = signal<string>('');
  protected versionsModalOpen = signal<boolean>(false);
  protected versionsLoading = signal<boolean>(false);
  protected versions = signal<RelatorioVersaoItem[]>([]);
  protected isRestoring = signal<boolean>(false);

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
    this.loadPowerBiEstado();
  }

  protected async loadPowerBiEstado(): Promise<void> {
    this.powerBiLoading.set(true);
    this.powerBiError.set(null);
    try {
      const estado = await this.relatorioService.getEstado();
      this.powerBiEstado.set(estado);
    } catch (err: any) {
      this.powerBiError.set(
        err?.error?.error || err?.message || 'Não foi possível obter o estado do Power BI',
      );
    } finally {
      this.powerBiLoading.set(false);
    }
  }

  protected isXlsxFile(name: string): boolean {
    return name.toLowerCase().endsWith('.xlsx');
  }

  protected async publishToWeb(file: DriveEntry): Promise<void> {
    const matchIso = file.name.match(/20\d{2}(\d{2})/);
    const matchW = file.name.match(/(?:W|semana[_\s-]?)(\d{1,2})/i);
    const detected = matchIso ? matchIso[1] : matchW ? matchW[1] : '';
    const confirmed = await this.confirmationDialog.confirm({
      titleKey: 'Publicar no Portal Web',
      messageKey: `Publicar "${file.name}" no Relatório Web${detected ? ' (Semana ' + detected + ')' : ''}? Esta ação atualiza apenas o cartão dessa semana no Portal Web e não altera o Power BI.`,
      confirmLabelKey: 'Publicar no Portal Web',
      cancelLabelKey: 'Cancelar',
      isDangerousConfirm: false,
    });
    if (!confirmed) return;

    try {
      const apiUrl = this.appConfig.appConfiguration?.apiUrl ?? '';
      const resp = await firstValueFrom(
        this.http.post<{ semanaNum: number; webKey: string }>(
          `${apiUrl}/backoffice/relatorio-web/publicar`,
          { sourceKey: file.key, semana: detected },
        ),
      );
      this.snackbar
        .success(
          'Publicado no Portal Web',
          `Semana ${resp.semanaNum} atualizada no Relatório Web (Power BI intacto).`,
        )
        .during(5000)
        .show();
    } catch (err: any) {
      this.snackbar
        .danger(
          'Erro ao publicar no Portal Web',
          err?.error?.error || err?.message || 'Não foi possível publicar.',
        )
        .during(5000)
        .show();
    }
  }

  protected openPublishModal(file: DriveEntry): void {
    this.publishTarget.set(file);
    const matchIso = file.name.match(/20\d{4}/);
    const matchW = file.name.match(/(?:W|semana[_\s-]?)(\d{2})/i);
    if (matchIso) {
      this.publishSemana.set(matchIso[0]);
    } else if (matchW) {
      this.publishSemana.set(`2026${matchW[1]}`);
    } else {
      this.publishSemana.set('');
    }
    this.publishModalOpen.set(true);
  }

  protected async confirmPublish(): Promise<void> {
    const target = this.publishTarget();
    if (!target) return;
    this.isPublishing.set(true);
    try {
      const resp = await this.relatorioService.publicar(
        target.key,
        this.publishSemana().trim() || 'sem',
      );
      this.publishModalOpen.set(false);
      const pbiStatus = resp.powerBi?.status ?? '';
      this.snackbar
        .success(
          'Relatório publicado no Power BI',
          `${target.name} publicado (${pbiStatus})`,
        )
        .during(5000)
        .show();
      await this.loadPowerBiEstado();
    } catch (err: any) {
      const msg =
        err?.error?.error ||
        err?.message ||
        'Erro ao publicar relatório para o Power BI';
      const missing = err?.error?.missingSheets;
      const detail = Array.isArray(missing) && missing.length
        ? `${msg}: ${missing.join(', ')}`
        : msg;
      this.snackbar
        .danger('Falha na publicação Power BI', detail)
        .during(6000)
        .show();
    } finally {
      this.isPublishing.set(false);
    }
  }

  protected async openVersionsModal(): Promise<void> {
    this.versionsModalOpen.set(true);
    this.versionsLoading.set(true);
    try {
      const res = await this.relatorioService.getVersoes();
      this.versions.set(res.items ?? []);
    } catch (err: any) {
      this.snackbar
        .danger(
          'Erro ao carregar histórico',
          err?.error?.error || err?.message || 'Não foi possível listar versões',
        )
        .during(4000)
        .show();
    } finally {
      this.versionsLoading.set(false);
    }
  }

  protected async restoreVersion(item: RelatorioVersaoItem): Promise<void> {
    const confirmed = await this.confirmationDialog.confirm({
      titleKey: 'Confirmar Reposição de Versão',
      messageKey: `Tens a certeza que pretendes repor "${item.name}" como relatório ativo no Power BI?`,
      confirmLabelKey: 'Sim, Repor',
      cancelLabelKey: 'Cancelar',
      isDangerousConfirm: true,
    });
    if (!confirmed) return;

    this.isRestoring.set(true);
    try {
      const resp = await this.relatorioService.repor(item.key);
      this.snackbar
        .success(
          'Versão reposta',
          `${item.name} reposta no Power BI (${resp.powerBi?.status ?? 'OK'})`,
        )
        .during(5000)
        .show();
      this.versionsModalOpen.set(false);
      await this.loadPowerBiEstado();
    } catch (err: any) {
      this.snackbar
        .danger(
          'Erro ao repor versão',
          err?.error?.error || err?.message || 'Não foi possível repor a versão',
        )
        .during(5000)
        .show();
    } finally {
      this.isRestoring.set(false);
    }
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
    const names = files.map((f) => f.name).join(', ');
    const folderLabel = this.currentPrefix() || this.translate.instant('drive.root');
    const confirmed = await this.confirmationDialog.confirm({
      titleKey: 'drive.confirmUpload.title',
      messageKey: 'drive.confirmUpload.message',
      messageParams: { count: files.length, names, folder: folderLabel },
      confirmLabelKey: 'drive.confirmUpload.confirm',
      cancelLabelKey: 'drive.confirmUpload.cancel',
      isDangerousConfirm: false,
    });
    if (!confirmed) return;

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
