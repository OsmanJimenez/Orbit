import { Injectable, effect, inject } from '@angular/core';
import { PreferencesService } from '../../core/configuration/preferences.service';
import { WorkspaceService } from '../../features/workspace/workspace.service';
import {
  HostToAppEventType,
  ORBIT_BRIDGE_PROTOCOL,
  OrbitHostMessage,
  parseAppBridgeMessage,
} from './app-bridge.models';

interface RegisteredFrame {
  readonly sessionKey: string;
  readonly origin: string;
  readonly iframe: HTMLIFrameElement;
}

@Injectable({ providedIn: 'root' })
export class AppBridgeService {
  private readonly workspace = inject(WorkspaceService);
  private readonly preferences = inject(PreferencesService);

  private readonly frames = new Map<string, RegisteredFrame>();
  private initialized = false;

  constructor() {
    this.initListener();

    effect(() => {
      const effectiveTheme = this.preferences.resolveEffectiveTheme();
      const preference = this.preferences.theme();
      for (const frame of this.frames.values()) {
        this.postToFrame(frame, 'HOST_THEME_CHANGED', {
          theme: effectiveTheme,
          preference,
        });
      }
    });

    effect(() => {
      const viewMode = this.workspace.viewMode();
      const activeKey = this.workspace.activeSessionKey();
      for (const frame of this.frames.values()) {
        const visible = viewMode === 'workspace' && activeKey === frame.sessionKey;
        this.postToFrame(frame, 'HOST_VISIBILITY_CHANGED', { visible });
      }
    });
  }

  registerFrame(sessionKey: string, origin: string, iframe: HTMLIFrameElement): void {
    this.frames.set(sessionKey, { sessionKey, origin, iframe });
  }

  unregisterFrame(sessionKey: string, iframe: HTMLIFrameElement): void {
    const existing = this.frames.get(sessionKey);
    if (existing && existing.iframe === iframe) {
      this.frames.delete(sessionKey);
    }
  }

  notifyFrameLoaded(sessionKey: string): void {
    const frame = this.frames.get(sessionKey);
    if (!frame) return;
    this.postToFrame(frame, 'HOST_INIT', {
      host: 'orbit',
      protocol: ORBIT_BRIDGE_PROTOCOL,
      theme: this.preferences.resolveEffectiveTheme(),
    });
  }

  requestCloseCheck(sessionKey: string): void {
    const frame = this.frames.get(sessionKey);
    if (!frame) return;
    this.postToFrame(frame, 'HOST_CLOSE_REQUESTED', {});
  }

  private postToFrame(
    frame: RegisteredFrame,
    type: HostToAppEventType,
    payload: Record<string, unknown>,
  ): void {
    try {
      const targetWindow = frame.iframe.contentWindow;
      if (!targetWindow) return;
      const message: OrbitHostMessage = {
        protocol: ORBIT_BRIDGE_PROTOCOL,
        type,
        payload,
      };
      targetWindow.postMessage(message, frame.origin);
    } catch {
      // Cross-origin frame may not be ready yet
    }
  }

  private initListener(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    window.addEventListener('message', (event) => this.handleMessage(event));
  }

  handleMessage(event: MessageEvent): void {
    const parsed = parseAppBridgeMessage(event.data);
    if (!parsed) return;

    let matched: RegisteredFrame | undefined;
    for (const frame of this.frames.values()) {
      if (frame.iframe.contentWindow === event.source && frame.origin === event.origin) {
        matched = frame;
        break;
      }
    }
    if (!matched) {
      return;
    }

    const p = parsed.payload ?? {};
    switch (parsed.type) {
      case 'APP_READY':
        this.workspace.applyBridgeState(matched.sessionKey, { state: 'ready' });
        break;
      case 'APP_BUSY':
        this.workspace.applyBridgeState(matched.sessionKey, {
          state: 'busy',
          busyReason: typeof p['reason'] === 'string' ? p['reason'] : undefined,
        });
        break;
      case 'APP_IDLE':
        this.workspace.applyBridgeState(matched.sessionKey, {
          state: 'ready',
          busyReason: undefined,
        });
        break;
      case 'APP_DIRTY':
        this.workspace.applyBridgeState(matched.sessionKey, {
          state: p['dirty'] === false ? 'ready' : 'dirty',
          dirtyReason: typeof p['reason'] === 'string' ? p['reason'] : undefined,
        });
        break;
      case 'APP_ERROR':
        this.workspace.applyBridgeState(matched.sessionKey, {
          state: 'error',
          errorMessage:
            typeof p['message'] === 'string' ? p['message'] : 'La aplicación reportó un error.',
        });
        break;
      case 'APP_ROUTE_CHANGED':
        if (typeof p['route'] === 'string') {
          this.workspace.applyBridgeState(matched.sessionKey, { reportedRoute: p['route'] });
        }
        break;
      case 'APP_REQUEST_FOCUS':
        this.workspace.activateTab(matched.sessionKey);
        break;
      case 'APP_CLOSE_RESPONSE':
        if (p['allowClose'] === true) {
          this.workspace.closeTab(matched.sessionKey);
        }
        break;
    }
  }
}
