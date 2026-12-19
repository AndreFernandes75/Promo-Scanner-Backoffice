import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { DriveEntry, DriveListResult, MinioConfig } from 'core/models';
import { AppConfigurationService } from 'core/services/app-configuration/app-configuration.service';
import { AuthService } from 'core/services/auth/auth.service';

@Injectable({
  providedIn: 'root',
})
export class DriveService {
  private http = inject(HttpClient);
  private appConfig = inject(AppConfigurationService);
  private authService = inject(AuthService);

  private s3Client?: S3Client;
  private initializedBucket = false;

  private get minioConfig(): MinioConfig {
    return (
      this.appConfig.appConfiguration?.minio ?? {
        mode: 'minio-direct',
        endpoint: 'http://localhost:9000',
        consoleUrl: 'http://localhost:9001',
        bucket: 'promoscanner-drive',
        region: 'eu-west-1',
        accessKeyId: 'minioadmin',
        secretAccessKey: 'minioadmin123',
        defaultFolders: [
          'Cabazes',
          'Relatorios-Oficiais',
          'Relacoes-Insignias',
          'Uploads-Cliente',
        ],
      }
    );
  }

  public get bucketName(): string {
    return this.minioConfig.bucket;
  }

  public get consoleUrl(): string {
    return this.minioConfig.consoleUrl;
  }

  public get mode(): 'minio-direct' | 'backend' {
    return this.minioConfig.mode;
  }

  private get backendBaseUrl(): string {
    return `${this.appConfig.appConfiguration?.apiUrl ?? ''}/drive`;
  }

  private getClient(): S3Client {
    if (!this.s3Client) {
      const cfg = this.minioConfig;
      this.s3Client = new S3Client({
        endpoint: cfg.endpoint,
        region: cfg.region,
        forcePathStyle: true,
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
        credentials: {
          accessKeyId: cfg.accessKeyId,
          secretAccessKey: cfg.secretAccessKey,
        },
      });
    }
    return this.s3Client;
  }

  private normalizePrefix(raw = ''): string {
    let clean = String(raw || '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '')
      .replace(/\.\./g, '');
    if (clean && !clean.endsWith('/')) {
      clean += '/';
    }
    return clean;
  }

  private sanitizeSegment(raw = ''): string {
    return String(raw || '')
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '-')
      .replace(/\.\./g, '');
  }

  private async ensureBucketAndDefaultFolders(): Promise<void> {
    if (this.initializedBucket) {
      return;
    }
    const client = this.getClient();
    const bucket = this.minioConfig.bucket;
    let created = false;

    try {
      await client.send(new HeadBucketCommand({ Bucket: bucket }));
    } catch {
      await client.send(new CreateBucketCommand({ Bucket: bucket }));
      created = true;
    }

    const probe = await client.send(
      new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 1 }),
    );
    if (created || !probe.Contents || probe.Contents.length === 0) {
      for (const folder of this.minioConfig.defaultFolders ?? []) {
        const cleanFolder = this.sanitizeSegment(folder);
        if (!cleanFolder) continue;
        await client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: `${cleanFolder}/.keep`,
            Body: new Uint8Array(0),
            ContentType: 'application/octet-stream',
          }),
        );
      }
    }

    this.initializedBucket = true;
  }

  public async list(prefix = ''): Promise<DriveListResult> {
    const cleanPrefix = this.normalizePrefix(prefix);

    if (this.minioConfig.mode === 'backend') {
      const params = new HttpParams().set('prefix', cleanPrefix);
      return firstValueFrom(
        this.http.get<DriveListResult>(`${this.backendBaseUrl}/list`, {
          params,
        }),
      );
    }

    await this.ensureBucketAndDefaultFolders();
    const client = this.getClient();
    const bucket = this.minioConfig.bucket;

    const response = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: cleanPrefix,
        Delimiter: '/',
      }),
    );

    const folders: DriveEntry[] = (response.CommonPrefixes ?? [])
      .map((cp) => cp.Prefix ?? '')
      .filter((p) => p && p !== cleanPrefix)
      .map((fullPrefix) => ({
        name: fullPrefix.slice(cleanPrefix.length).replace(/\/$/, ''),
        key: fullPrefix,
        type: 'folder' as const,
        size: 0,
        lastModified: null,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const files: DriveEntry[] = (response.Contents ?? [])
      .filter((obj) => {
        const key = obj.Key ?? '';
        return key !== cleanPrefix && !key.endsWith('/.keep') && key !== '.keep';
      })
      .map((obj) => {
        const key = obj.Key ?? '';
        return {
          name: key.slice(cleanPrefix.length),
          key,
          type: 'file' as const,
          size: obj.Size ?? 0,
          lastModified: obj.LastModified ? obj.LastModified.toISOString() : null,
        };
      })
      .sort((a, b) =>
        (b.lastModified ?? '').localeCompare(a.lastModified ?? ''),
      );

    return {
      bucket,
      prefix: cleanPrefix,
      folders,
      files,
    };
  }

  public async createFolder(prefix: string, name: string): Promise<void> {
    const cleanPrefix = this.normalizePrefix(prefix);
    const cleanName = this.sanitizeSegment(name);
    if (!cleanName) {
      throw new Error('Nome de pasta inválido');
    }

    if (this.minioConfig.mode === 'backend') {
      await firstValueFrom(
        this.http.post(`${this.backendBaseUrl}/folder`, {
          prefix: cleanPrefix,
          name: cleanName,
        }),
      );
      return;
    }

    await this.ensureBucketAndDefaultFolders();
    await this.getClient().send(
      new PutObjectCommand({
        Bucket: this.minioConfig.bucket,
        Key: `${cleanPrefix}${cleanName}/.keep`,
        Body: new Uint8Array(0),
        ContentType: 'application/octet-stream',
        Metadata: {
          'created-by': this.authService.displayName || 'backoffice',
        },
      }),
    );
  }

  public async uploadFiles(prefix: string, files: File[]): Promise<void> {
    const cleanPrefix = this.normalizePrefix(prefix);
    if (!files.length) {
      return;
    }

    if (this.minioConfig.mode === 'backend') {
      const formData = new FormData();
      formData.append('prefix', cleanPrefix);
      for (const file of files) {
        formData.append('files', file, file.name);
      }
      await firstValueFrom(
        this.http.post(`${this.backendBaseUrl}/upload`, formData),
      );
      return;
    }

    await this.ensureBucketAndDefaultFolders();
    const client = this.getClient();
    const bucket = this.minioConfig.bucket;
    const uploader = this.authService.displayName || 'backoffice';

    for (const file of files) {
      const safeName = this.sanitizeSegment(file.name) || `ficheiro-${Date.now()}`;
      const bytes = new Uint8Array(await file.arrayBuffer());
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: `${cleanPrefix}${safeName}`,
          Body: bytes,
          ContentType: file.type || 'application/octet-stream',
          Metadata: {
            'uploaded-by': uploader.replace(/[^\x20-\x7E]/g, ''),
          },
        }),
      );
    }
  }

  public async downloadFile(entry: DriveEntry): Promise<void> {
    if (this.minioConfig.mode === 'backend') {
      const params = new HttpParams().set('key', entry.key);
      const blob = await firstValueFrom(
        this.http.get(`${this.backendBaseUrl}/download`, {
          params,
          responseType: 'blob',
        }),
      );
      this.triggerBrowserDownload(blob, entry.name);
      return;
    }

    const res = await this.getClient().send(
      new GetObjectCommand({
        Bucket: this.minioConfig.bucket,
        Key: entry.key,
      }),
    );

    if (!res.Body) {
      throw new Error('Conteúdo vazio');
    }
    const bytes = await res.Body.transformToByteArray();
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    const blob = new Blob([buffer], {
      type: res.ContentType || 'application/octet-stream',
    });
    this.triggerBrowserDownload(blob, entry.name);
  }

  public async renameEntry(entry: DriveEntry, newName: string): Promise<void> {
    const cleanName = newName.trim();
    if (!cleanName) {
      throw new Error('Nome inválido.');
    }
    if (this.minioConfig.mode === 'backend') {
      await firstValueFrom(
        this.http.post(`${this.backendBaseUrl}/rename`, {
          key: entry.key,
          newName: cleanName,
        }),
      );
      return;
    }
    throw new Error('Renomear apenas suportado em modo backend.');
  }

  public async deleteEntry(entry: DriveEntry): Promise<void> {
    if (this.minioConfig.mode === 'backend') {
      const params = new HttpParams().set('key', entry.key);
      await firstValueFrom(
        this.http.delete(`${this.backendBaseUrl}/object`, { params }),
      );
      return;
    }

    const client = this.getClient();
    const bucket = this.minioConfig.bucket;

    if (entry.type === 'folder') {
      const listed = await client.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: entry.key,
        }),
      );
      const objects = (listed.Contents ?? [])
        .map((o) => o.Key)
        .filter((k): k is string => Boolean(k))
        .map((Key) => ({ Key }));
      if (objects.length > 0) {
        await client.send(
          new DeleteObjectsCommand({
            Bucket: bucket,
            Delete: { Objects: objects },
          }),
        );
      }
      return;
    }

    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: entry.key,
      }),
    );
  }

  private triggerBrowserDownload(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }
}
