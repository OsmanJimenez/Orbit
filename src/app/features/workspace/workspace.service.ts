import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { PreferencesService } from '../../core/configuration/preferences.service';
import { PersistedSessionTab } from '../../core/persistence/local-storage.service';
import { OrbitApp, ProductTool } from '../../core/registry/app-registry.models';
import { AppRegistryService } from '../../core/registry/app-registry.service';
import { OrbitViewMode, WorkspaceTab, WorkspaceTabState } from './workspace.models';

let instanceCounter = 0;
let domOrderCounter = 0;

function nextInstanceId(sessionKey: string): string {
  instanceCounter += 1;
  return `${sessionKey}#${instanceCounter}`;
}

function nextDomOrder(): number {
  domOrderCounter += 1;
  return domOrderCounter;
}

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private readonly registry = inject(AppRegistryService);
  private readonly preferences = inject(PreferencesService);

  private readonly _tabs = signal<readonly WorkspaceTab[]>([]);
  private readonly _activeSessionKey = signal<string | null>(null);
  private readonly _viewMode = signal<OrbitViewMode>('catalog');
  private readonly _immersive = signal<boolean>(false);
  private readonly _closedHistory = signal<readonly PersistedSessionTab[]>([]);
  private readonly _sessionBannerDismissed = signal<boolean>(false);

  /** Logical tab order (for desktop/mobile tab bars) */
  readonly tabs = this._tabs.asReadonly();

  /**
   * Physical DOM order (immutable per instance).
   * Keeps <iframe> nodes stationary in the DOM when logical tabs are reordered,
   * preventing browser iframe reloads on browsers without moveBefore().
   */
  readonly domOrderedTabs = computed(() =>
    [...this._tabs()].sort((a, b) => a.domOrder - b.domOrder),
  );

  readonly activeSessionKey = this._activeSessionKey.asReadonly();
  readonly viewMode = this._viewMode.asReadonly();
  readonly immersive = this._immersive.asReadonly();
  readonly closedHistory = this._closedHistory.asReadonly();

  readonly activeTab = computed(() => {
    const key = this._activeSessionKey();
    if (!key) return null;
    return this._tabs().find((t) => t.sessionKey === key) ?? null;
  });

  readonly openSessionKeys = computed(() => new Set(this._tabs().map((t) => t.sessionKey)));
  readonly openProductIds = computed(() => new Set(this._tabs().map((t) => t.productId)));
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
    if (!saved || saved.tabs.length === 0) return null;

    const resolved: Array<{ app: OrbitApp; tool?: ProductTool; label: string }> = [];
    for (const item of saved.tabs) {
      const app = this.registry.getById(item.productId);
      if (!app || app.launch.type !== 'iframe') continue;
      const tool = item.toolId
        ? app.tools.find((t) => t.id === item.toolId)
        : undefined;
      resolved.push({
        app,
        tool,
        label: tool ? `${tool.name} (${app.name})` : app.name,
      });
    }

    if (resolved.length === 0) return null;
    return {
      entries: resolved,
      activeSessionKey: saved.activeSessionKey,
      savedAt: saved.savedAt,
    };
  });

  constructor() {
    effect(() => {
      const currentTabs = this._tabs();
      const activeKey = this._activeSessionKey();
      if (currentTabs.length > 0) {
        this.preferences.saveSession({
          tabs: currentTabs.map((t) => ({ productId: t.productId, toolId: t.toolId })),
          activeSessionKey: activeKey,
          savedAt: new Date().toISOString(),
        });
      }
    });
  }

  openApp(app: OrbitApp): void {
    this.preferences.recordRecent(app.id);

    if (app.launch.type === 'external') {
      this.openExternally(app.url);
      return;
    }

    const sessionKey = `product:${app.id}`;
    const existing = this._tabs().find((t) => t.sessionKey === sessionKey);
    if (existing) {
      this.activateTab(sessionKey);
      return;
    }

    this.createAndActivateTab({
      sessionKey,
      app,
      title: app.name,
      subtitle: app.tagline,
      launchUrl: app.url,
    });
  }

  openTool(app: OrbitApp, tool: ProductTool): void {
    this.preferences.recordRecent(app.id);

    if (app.launch.type === 'external') {
      this.openExternally(tool.executable ? tool.resolvedUrl : app.url);
      return;
    }

    // Per-tool policy: open independent session for verified executable tools
    if (app.launch.instancePolicy === 'per-tool' && tool.executable) {
      const sessionKey = tool.key;
      const existing = this._tabs().find((t) => t.sessionKey === sessionKey);
      if (existing) {
        this.activateTab(sessionKey);
        return;
      }

      this.createAndActivateTab({
        sessionKey,
        app,
        tool,
        title: tool.name,
        subtitle: app.name,
        launchUrl: tool.resolvedUrl,
      });
      return;
    }

    // Per-product policy: never clobber an already mounted product instance
    const productKey = `product:${app.id}`;
    const existingProduct = this._tabs().find((t) => t.sessionKey === productKey);
    if (existingProduct) {
      this.activateTab(productKey);
      return;
    }

    // Product not yet open: boot directly on verified deep link if executable
    this.createAndActivateTab({
      sessionKey: productKey,
      app,
      tool: tool.executable ? tool : undefined,
      title: app.name,
      subtitle: tool.executable ? tool.name : app.tagline,
      launchUrl: tool.executable ? tool.resolvedUrl : app.url,
    });
  }

  activateTab(sessionKey: string): void {
    const exists = this._tabs().some((t) => t.sessionKey === sessionKey);
    if (!exists) return;

    const now = new Date().toISOString();
    this._tabs.update((list) =>
      list.map((tab) => {
        if (tab.sessionKey === sessionKey) {
          const nextState: WorkspaceTabState =
            tab.state === 'background' || tab.state === 'mounted' ? 'active' : tab.state;
          return { ...tab, state: nextState, lastActivatedAt: now };
        }
        return this.transitionToBackground(tab);
      }),
    );
    this._activeSessionKey.set(sessionKey);
    this._viewMode.set('workspace');
  }

  goHome(): void {
    this._immersive.set(false);
    this._viewMode.set('catalog');
    this._tabs.update((list) => list.map((t) => this.transitionToBackground(t)));
  }

  returnToWorkspace(): void {
    if (this._tabs().length === 0) return;
    const target = this._activeSessionKey() ?? this._tabs()[0].sessionKey;
    this.activateTab(target);
  }

  requiresCloseConfirmation(sessionKey: string): {
    readonly confirm: boolean;
    readonly reason: string;
  } {
    const tab = this._tabs().find((t) => t.sessionKey === sessionKey);
    if (!tab) return { confirm: false, reason: '' };
    if (tab.state === 'busy') {
      return {
        confirm: true,
        reason: tab.busyReason ?? `${tab.title} informó que tiene un proceso activo.`,
      };
    }
    if (tab.state === 'dirty') {
      return {
        confirm: true,
        reason: tab.dirtyReason ?? `${tab.title} tiene cambios pendientes sin guardar.`,
      };
    }
    return { confirm: false, reason: '' };
  }

  closeTab(sessionKey: string): void {
    const current = this._tabs();
    const index = current.findIndex((t) => t.sessionKey === sessionKey);
    if (index === -1) return;

    const closed = current[index];
    const remaining = current.filter((t) => t.sessionKey !== sessionKey);
    this._tabs.set(remaining);
    this._closedHistory.update((h) =>
      [
        { productId: closed.productId, toolId: closed.toolId },
        ...h.filter(
          (entry) => !(entry.productId === closed.productId && entry.toolId === closed.toolId),
        ),
      ].slice(0, 8),
    );

    if (remaining.length === 0) {
      this._activeSessionKey.set(null);
      this._immersive.set(false);
      this._viewMode.set('catalog');
      this.preferences.saveSession(null);
      return;
    }

    if (this._activeSessionKey() === sessionKey) {
      const nextTab = remaining[Math.min(index, remaining.length - 1)];
      this._activeSessionKey.set(nextTab.sessionKey);
      if (this._viewMode() === 'workspace') {
        this.activateTab(nextTab.sessionKey);
      }
    }
  }

  reloadTab(sessionKey: string): void {
    this._tabs.update((list) =>
      list.map((tab) =>
        tab.sessionKey === sessionKey
          ? {
              ...tab,
              instanceId: nextInstanceId(sessionKey),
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

  moveTab(sessionKey: string, direction: 'left' | 'right'): void {
    this._tabs.update((list) => {
      const index = list.findIndex((t) => t.sessionKey === sessionKey);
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
    const [last, ...rest] = this._closedHistory();
    if (!last) return false;
    this._closedHistory.set(rest);
    const app = this.registry.getById(last.productId);
    if (!app) return false;
    if (last.toolId) {
      const tool = app.tools.find((t) => t.id === last.toolId);
      if (tool) {
        this.openTool(app, tool);
        return true;
      }
    }
    this.openApp(app);
    return true;
  }

  restoreSavedSession(): void {
    const restorable = this.restorableSession();
    if (!restorable) return;
    const now = new Date().toISOString();

    const restoredTabs: WorkspaceTab[] = restorable.entries.map((entry) => {
      const useTool =
        entry.tool && entry.tool.executable && entry.app.launch.instancePolicy === 'per-tool';
      const sessionKey = useTool ? entry.tool!.key : `product:${entry.app.id}`;
      return {
        sessionKey,
        instanceId: nextInstanceId(sessionKey),
        domOrder: nextDomOrder(),
        productId: entry.app.id,
        toolId: useTool ? entry.tool!.id : undefined,
        app: entry.app,
        tool: useTool ? entry.tool : undefined,
        title: useTool ? entry.tool!.name : entry.app.name,
        subtitle: useTool ? entry.app.name : entry.app.tagline,
        launchUrl:
          entry.tool && entry.tool.executable ? entry.tool.resolvedUrl : entry.app.url,
        securityProfile: entry.app.launch.securityProfile,
        state: 'initializing',
        loadEventFired: false,
        bridgeConnected: false,
        openedAt: now,
        lastActivatedAt: now,
      };
    });

    const targetActive =
      restorable.activeSessionKey &&
      restoredTabs.some((t) => t.sessionKey === restorable.activeSessionKey)
        ? restorable.activeSessionKey
        : restoredTabs[0].sessionKey;

    this._tabs.set(restoredTabs);
    this._activeSessionKey.set(targetActive);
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

  openExternally(url: string): void {
    if (typeof window === 'undefined') return;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  markFrameLoaded(sessionKey: string, instanceId: string): void {
    this._tabs.update((list) =>
      list.map((tab) => {
        if (tab.sessionKey !== sessionKey || tab.instanceId !== instanceId) return tab;
        const isCurrentlyActive =
          this._viewMode() === 'workspace' && this._activeSessionKey() === sessionKey;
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

  markFrameTimeout(sessionKey: string, instanceId: string): void {
    this._tabs.update((list) =>
      list.map((tab) =>
        tab.sessionKey === sessionKey &&
        tab.instanceId === instanceId &&
        tab.state === 'initializing'
          ? { ...tab, state: 'timeout' }
          : tab,
      ),
    );
  }

  markFrameError(sessionKey: string, instanceId: string, message: string): void {
    this._tabs.update((list) =>
      list.map((tab) =>
        tab.sessionKey === sessionKey && tab.instanceId === instanceId
          ? { ...tab, state: 'error', errorMessage: message }
          : tab,
      ),
    );
  }

  applyBridgeState(
    sessionKey: string,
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
        tab.sessionKey === sessionKey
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

  private createAndActivateTab(opts: {
    readonly sessionKey: string;
    readonly app: OrbitApp;
    readonly tool?: ProductTool;
    readonly title: string;
    readonly subtitle: string;
    readonly launchUrl: string;
  }): void {
    const now = new Date().toISOString();
    const newTab: WorkspaceTab = {
      sessionKey: opts.sessionKey,
      instanceId: nextInstanceId(opts.sessionKey),
      domOrder: nextDomOrder(),
      productId: opts.app.id,
      toolId: opts.tool?.id,
      app: opts.app,
      tool: opts.tool,
      title: opts.title,
      subtitle: opts.subtitle,
      launchUrl: opts.launchUrl,
      securityProfile: opts.app.launch.securityProfile,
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
    this._activeSessionKey.set(opts.sessionKey);
    this._viewMode.set('workspace');
    this._closedHistory.update((h) =>
      h.filter(
        (entry) => !(entry.productId === opts.app.id && entry.toolId === opts.tool?.id),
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
