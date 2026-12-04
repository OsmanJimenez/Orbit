export type AppCategory =
  | 'productivity'
  | 'media'
  | 'utilities'
  | 'development'
  | 'exploration';

export type AppLaunchType = 'iframe' | 'external';

export type InstancePolicy = 'per-product' | 'per-tool' | 'multiple';

export type SecurityProfile =
  | 'standard-tool'
  | 'media-studio'
  | 'interactive-app'
  | 'spatial-explorer'
  | 'restricted';

export type AppCompatibility =
  | 'compatible'
  | 'compatible_with_limitations'
  | 'requires_adjustments'
  | 'external_only'
  | 'pending_validation';

export interface ProductTool {
  readonly id: string;
  readonly key: string; // stable "tool:<productId>:<toolId>"
  readonly productId: string;
  readonly productName: string;
  readonly productIcon: string;
  readonly productAccentColor: string;
  readonly groupId: string;
  readonly groupName: string;
  readonly name: string;
  readonly description: string;
  readonly route?: string;
  readonly resolvedUrl: string;
  readonly executable: boolean;
  readonly keywords: readonly string[];
}

export interface ProductToolGroup {
  readonly id: string;
  readonly name: string;
  readonly tools: readonly ProductTool[];
}

export interface ProductLaunchConfig {
  readonly type: AppLaunchType;
  readonly instancePolicy: InstancePolicy;
  readonly securityProfile: SecurityProfile;
}

export interface OrbitApp {
  readonly id: string;
  readonly name: string;
  readonly tagline: string;
  readonly description: string;
  readonly url: string; // canonical baseUrl
  readonly origin: string;
  readonly repositoryUrl?: string;
  readonly category: AppCategory;
  readonly icon: string;
  readonly cover: string;
  readonly accentColor: string;
  readonly launch: ProductLaunchConfig;
  readonly compatibility: AppCompatibility;
  readonly compatibilityNote?: string;
  readonly keywords: readonly string[];
  readonly capabilities: readonly string[];
  readonly groups: readonly ProductToolGroup[];
  readonly tools: readonly ProductTool[];
}

export interface RegistryIndexDocument {
  readonly schemaVersion: 2;
  readonly products: readonly string[];
}

export interface RegistryValidationError {
  readonly source?: string;
  readonly appId?: string;
  readonly field: string;
  readonly message: string;
}

export interface ProductValidationResult {
  readonly valid: boolean;
  readonly product?: OrbitApp;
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

export const INSTANCE_POLICY_LABELS: Readonly<Record<InstancePolicy, string>> = {
  'per-product': 'Instancia única por producto',
  'per-tool': 'Sesión independiente por herramienta',
  multiple: 'Múltiples instancias permitidas',
};
