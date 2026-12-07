import { UserManagerSettings } from 'oidc-client-ts';

export interface MinioConfig {
  mode: 'minio-direct' | 'backend';
  endpoint: string;
  consoleUrl: string;
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  defaultFolders: string[];
}

export interface AppConfiguration {
  apiUrl: string;
  useMockData: boolean;
  enableDevDemoLogin: boolean;
  keycloak: KeycloakConfig;
  minio: MinioConfig;
  roleMapping: RoleMap;
}

export interface KeycloakConfig {
  account: string;
  auth: UserManagerSettings;
}

export interface RoleMap {
  [productRole: string]: string[];
}
