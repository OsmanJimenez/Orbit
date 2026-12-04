import { OrbitApp } from '../../core/registry/app-registry.models';

export type WorkspaceTabState =
  | 'initializing'
  | 'mounted'
  | 'active'
  | 'background'
  | 'ready'
  | 'busy'
  | 'dirty'
  | 'error'
  | 'unknown';

export type OrbitViewMode = 'catalog' | 'workspace';

export interface WorkspaceTab {
  readonly appId: string;
  readonly instanceId: string;
  readonly app: OrbitApp;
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
  initializing: 'Inicializando',
  mounted: 'Instancia montada',
  active: 'Activa',
  background: 'En segundo plano',
  ready: 'Preparada',
  busy: 'Procesando',
  dirty: 'Cambios sin guardar',
  error: 'Error conocido',
  unknown: 'Estado no verificable',
};
