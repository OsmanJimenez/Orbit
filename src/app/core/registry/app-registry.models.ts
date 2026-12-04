export type AppCategory =
  | 'productivity'
  | 'media'
  | 'utilities'
  | 'development'
  | 'exploration';

export type AppLaunchMode = 'embedded' | 'external';

export type AppCompatibility =
  | 'compatible'
  | 'compatible_with_limitations'
  | 'requires_adjustments'
  | 'external_only'
  | 'pending_validation';

export interface AppAction {
  readonly id: string;
  readonly name: string;
  readonly keywords: readonly string[];
}

export interface AppIframePermissions {
  readonly allow: readonly string[];
  readonly sandbox: readonly string[];
}

export interface OrbitApp {
  readonly id: string;
  readonly name: string;
  readonly tagline: string;
  readonly description: string;
  readonly url: string;
  readonly origin: string;
  readonly repositoryUrl?: string;
  readonly category: AppCategory;
  readonly icon: string;
  readonly cover: string;
  readonly accentColor: string;
  readonly launchMode: AppLaunchMode;
  readonly compatibility: AppCompatibility;
  readonly compatibilityNote?: string;
  readonly iframePermissions: AppIframePermissions;
  readonly keywords: readonly string[];
  readonly capabilities: readonly string[];
  readonly actions: readonly AppAction[];
}

export interface AppRegistryDocument {
  readonly schemaVersion: number;
  readonly applications: readonly OrbitApp[];
}

export interface RegistryValidationError {
  readonly index?: number;
  readonly appId?: string;
  readonly field: string;
  readonly message: string;
}

export interface RegistryValidationResult {
  readonly valid: boolean;
  readonly schemaVersion: number;
  readonly applications: readonly OrbitApp[];
  readonly errors: readonly RegistryValidationError[];
}

export const APP_CATEGORIES: ReadonlyArray<{
  readonly id: AppCategory;
  readonly label: string;
}> = [
  { id: 'productivity', label: 'Productividad' },
  { id: 'media', label: 'Multimedia' },
  { id: 'utilities', label: 'Utilidades' },
  { id: 'development', label: 'Desarrollo' },
  { id: 'exploration', label: 'Exploración' },
];

export const COMPATIBILITY_LABELS: Readonly<Record<AppCompatibility, string>> = {
  compatible: 'Compatible en Orbit',
  compatible_with_limitations: 'Compatible con limitaciones',
  requires_adjustments: 'Requiere ajustes',
  external_only: 'Apertura externa',
  pending_validation: 'Pendiente de validación',
};
