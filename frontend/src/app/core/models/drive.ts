export interface DriveEntry {
  name: string;
  key: string;
  type: 'folder' | 'file';
  size: number;
  lastModified: string | null;
}

export interface DriveListResult {
  bucket: string;
  prefix: string;
  folders: DriveEntry[];
  files: DriveEntry[];
}
