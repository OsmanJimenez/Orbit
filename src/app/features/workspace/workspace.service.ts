import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { PreferencesService } from '../../core/configuration/preferences.service';
import { OrbitApp } from '../../core/registry/app-registry.models';
import { AppRegistryService } from '../../core/registry/app-registry.service';
import { OrbitViewMode, WorkspaceTab, WorkspaceTabState } from './workspace.models';

let instanceCounter = 0;

function nextInstanceId(appId: string): string {
  instanceCounter += 1;
  return `${appId}#${instanceCounter}`;
}

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private readonly registry = inject(AppRegistryService);
  private readonly preferences = inject(PreferencesService);

  private readonly _tabs = signal<readonly WorkspaceTab[]>([]);
  private readonly _activeTabId = signal<string | null>(null);
  private readonly _viewMode = signal<OrbitViewMode>('catalog');
  private readonly _immersive = signal<boolean>(false);
  private readonly _closedHistory = signal<readonly string[]>([]);
  private readonly _sessionBannerDismissed = signal<boolean>(false);

  readonly tabs = this._tabs.asReadonly();
  readonly activeTabId = this._activeTabId.asReadonly();
  readonly viewMode = this._viewMode.asReadonly();
  readonly immersive = this._immersive.asReadonly();
  readonly closedHistory = this._closedHistory.asReadonly();

  readonly activeTab = computed(() => {
    const id = this._activeTabId();
    if (!id) return null;
    return this._tabs().find((t) => t.appId === id) ?? null;
  });

  readonly openAppIds = computed(() => new Set(this._tabs().map((t) => t.appId)));
  readonly openCount = computed(() => this._tabs().length);
  readonly hasOpenTabs = computed(() => this._tabs().length > 0);

  readonly hasBusyOrDirtyTabs = computed(() =>
    this._tabs().some((t) => t.state === 'busy' || t.state === 'dirty'),
  );

  readonly restorableSession = computed(() => {
    if (this._sessionBannerDismissed() || this._tabs().length > 0) {
      return null;
    }
    const saved = this.preferences.lastSession();
    if (!saved || saved.tabIds.length === 0) return null;
    const validApps = saved.tabIds
      .map((id) => this.registry.getById(id))
      .filter((app): app is OrbitApp => Boolean(app && app.launchMode === 'embedded'));
    if (validApps.length === 0) return null;
    return {
      apps: validApps,
      activeTabId: saved.activeTabId,
      savedAt: saved.savedAt,
    };
  });

  constructor() {
    effect(() => {
      const currentTabs = this._tabs();
      const activeId = this._activeTabId();
      if (currentTabs.length > 0) {
        this.preferences.saveSession({
          tabIds: currentTabs.map((t) => t.appId),
          activeTabId: activeId,
          savedAt: new Date().toISOString(),
        });
      }
    });
  }

  openApp(app: OrbitApp): void {
    this.preferences.recordRecent(app.id);

    if (app.launchMode === 'external') {
      this.openExternally(app);
      return;
    }

    const existing = this._tabs().find((t) => t.appId === app.id);
    if (existing) {
      this.activateTab(app.id);
      return;
    }

    const now = new Date().toISOString();
    const newTab: WorkspaceTab = {
      appId: app.id,
      instanceId: nextInstanceId(app.id),
      app,
      state: 'initializing',
      loadEventFired: false,
      bridgeConnected: false,
      openedAt: now,
      lastActivatedAt: now,
    };

    this._tabs.update((list) => [
      ...list.map((t) => this.transitionToBackground(t)),
      newTab,
    ]);
    this._activeTabId.set(app.id);
    this._viewMode.set('workspace');
    this._closedHistory.update((h) => h.filter((id) => id !== app.id));
  }

  activateTab(appId: string): void {
    const exists = this._tabs().some((t) => t.appId === appId);
    if (!exists) return;

    const now = new Date().toISOString();
    this._tabs.update((list) =>
      list.map((tab) => {
        if (tab.appId === appId) {
          const nextState: WorkspaceTabState =
            tab.state === 'background' || tab.state === 'mounted' ? 'active' : tab.state;
          return { ...tab, state: nextState, lastActivatedAt: now };
        }
        return this.transitionToBackground(tab);
      }),
    );
    this._activeTabId.set(appId);
    this._viewMode.set('workspace');
  }

  goHome(): void {
    this._immersive.set(false);
    this._viewMode.set('catalog');
    this._tabs.update((list) => list.map((t) => this.transitionToBackground(t)));
  }

  returnToWorkspace(): void {
    if (this._tabs().length === 0) return;
    const target = this._activeTabId() ?? this._tabs()[0].appId;
    this.activateTab(target);
  }

  requiresCloseConfirmation(appId: string): { readonly confirm: boolean; readonly reason: string } {
    const tab = this._tabs().find((t) => t.appId === appId);
    if (!tab) return { confirm: false, reason: '' };
    if (tab.state === 'busy') {
      return {
        confirm: true,
        reason: tab.busyReason ?? `${tab.app.name} informó que tiene un proceso activo.`,
      };
    }
    if (tab.state === 'dirty') {
      return {
        confirm: true,
        reason: tab.dirtyReason ?? `${tab.app.name} tiene cambios pendientes sin guardar.`,
      };
    }
    return { confirm: false, reason: '' };
  }

  closeTab(appId: string): void {
    const current = this._tabs();
    const index = current.findIndex((t) => t.appId === appId);
    if (index === -1) return;

    const remaining = current.filter((t) => t.appId !== appId);
    this._tabs.set(remaining);
    this._closedHistory.update((h) => [appId, ...h.filter((id) => id !== appId)].slice(0, 8));

    if (remaining.length === 0) {
      this._activeTabId.set(null);
      this._immersive.set(false);
      this._viewMode.set('catalog');
      this.preferences.saveSession(null);
      return;
    }

    if (this._activeTabId() === appId) {
      const nextTab = remaining[Math.min(index, remaining.length - 1)];
      this._activeTabId.set(nextTab.appId);
      if (this._viewMode() === 'workspace') {
        this.activateTab(nextTab.appId);
      }
    }
  }

  reloadTab(appId: string): void {
    this._tabs.update((list) =>
      list.map((tab) =>
        tab.appId === appId
          ? {
              ...tab,
              instanceId: nextInstanceId(appId),
              state: 'initializing',
              loadEventFired: false,
              bridgeConnected: false,
              busyReason: undefined,
              dirtyReason: undefined,
              errorMessage: undefined,
            }
          : tab,
      ),
    );
  }

  moveTab(appId: string, direction: 'left' | 'right'): void {
    this._tabs.update((list) => {
      const index = list.findIndex((t) => t.appId === appId);
      if (index === -1) return list;
      const targetIndex = direction === 'left' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= list.length) return list;
      const copy = [...list];
      const [item] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, item);
      return copy;
    });
  }

  restoreLastClosedTab(): boolean {
    const [lastId, ...rest] = this._closedHistory();
    if (!lastId) return false;
    const app = this.registry.getById(lastId);
    this._closedHistory.set(rest);
    if (!app) return false;
    this.openApp(app);
    return true;
  }

  restoreSavedSession(): void {
    const restorable = this.restorableSession();
    if (!restorable) return;
    const now = new Date().toISOString();
    const targetActive =
      restorable.activeTabId && restorable.apps.some((a) => a.id === restorable.activeTabId)
        ? restorable.activeTabId
        : restorable.apps[0].id;

    const restoredTabs: WorkspaceTab[] = restorable.apps.map((app) => ({
      appId: app.id,
      instanceId: nextInstanceId(app.id),
      app,
      state: 'initializing',
      loadEventFired: false,
      bridgeConnected: false,
      openedAt: now,
      lastActivatedAt: now,
    }));

    this._tabs.set(restoredTabs);
    this._activeTabId.set(targetActive);
    this._viewMode.set('workspace');
  }

  dismissSavedSession(): void {
    this._sessionBannerDismissed.set(true);
    this.preferences.saveSession(null);
  }

  toggleImmersive(): void {
    if (this._viewMode() !== 'workspace') return;
    this._immersive.update((v) => !v);
  }

  exitImmersive(): void {
    this._immersive.set(false);
  }

  openExternally(app: OrbitApp): void {
    if (typeof window === 'undefined') return;
    window.open(app.url, '_blank', 'noopener,noreferrer');
  }

  markFrameLoaded(appId: string, instanceId: string): void {
    this._tabs.update((list) =>
      list.map((tab) => {
        if (tab.appId !== appId || tab.instanceId !== instanceId) return tab;
        const isCurrentlyActive =
          this._viewMode() === 'workspace' && this._activeTabId() === appId;
        // Do NOT claim "ready" solely from iframe load event — mark as active/mounted
        const nextState: WorkspaceTabState = tab.bridgeConnected
          ? tab.state
          : isCurrentlyActive
            ? 'active'
            : 'mounted';
        return {
          ...tab,
          loadEventFired: true,
          state: nextState,
          errorMessage: undefined,
        };
      }),
    );
  }

  markFrameError(appId: string, instanceId: string, message: string): void {
    this._tabs.update((list) =>
      list.map((tab) =>
        tab.appId === appId && tab.instanceId === instanceId
          ? { ...tab, state: 'error', errorMessage: message }
          : tab,
      ),
    );
  }

  applyBridgeState(
    appId: string,
    patch: {
      readonly state?: WorkspaceTabState;
      readonly busyReason?: string;
      readonly dirtyReason?: string;
      readonly errorMessage?: string;
      readonly reportedRoute?: string;
    },
  ): void {
    this._tabs.update((list) =>
      list.map((tab) =>
        tab.appId === appId
          ? {
              ...tab,
              bridgeConnected: true,
              state: patch.state ?? tab.state,
              busyReason: patch.busyReason,
              dirtyReason: patch.dirtyReason,
              errorMessage: patch.errorMessage ?? tab.errorMessage,
              reportedRoute: patch.reportedRoute ?? tab.reportedRoute,
            }
          : tab,
      ),
    );
  }

  private transitionToBackground(tab: WorkspaceTab): WorkspaceTab {
    if (tab.state === 'active') {
      return { ...tab, state: 'background' };
    }
    return tab;
  }
}
