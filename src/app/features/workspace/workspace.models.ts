import {
  OrbitApp,
  ProductTool,
  SecurityProfile,
} from '../../core/registry/app-registry.models';

export type WorkspaceTabState =
  | 'initializing'
  | 'mounted'
  | 'active'
  | 'background'
  | 'ready'
  | 'busy'
  | 'dirty'
  | 'timeout'
  | 'error';

export type OrbitViewMode = 'catalog' | 'workspace';

export interface WorkspaceTab {
  readonly sessionKey: string; // "product:<id>" or "tool:<productId>:<toolId>"
  readonly instanceId: string; // stable DOM tracking key, changes ONLY on explicit reload
  readonly domOrder: number; // immutable physical DOM order to prevent iframe moves on reorder
  readonly productId: string;
  readonly toolId?: string;
  readonly app: OrbitApp;
  readonly tool?: ProductTool;
  readonly title: string;
  readonly subtitle: string;
  readonly launchUrl: string;
  readonly securityProfile: SecurityProfile;
  readonly state: WorkspaceTabState;
  readonly loadEventFired: boolean;
  readonly bridgeConnected: boolean;
  readonly busyReason?: string;
  readonly dirtyReason?: string;
  readonly errorMessage?: string;
  readonly reportedRoute?: string;
  readonly openedAt: string;
  readonly lastActivatedAt: string;
}

export const TAB_STATE_LABELS: Readonly<Record<WorkspaceTabState, string>> = {
  initializing: 'Cargando',
  mounted: 'Instancia montada',
  active: 'Activa',
  background: 'En segundo plano',
  ready: 'Preparada',
  busy: 'Procesando',
  dirty: 'Cambios sin guardar',
  timeout: 'Carga lenta / no confirmada',
  error: 'Error conocido',
};
