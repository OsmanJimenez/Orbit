import { Injectable, computed, inject, signal } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';
import { ORBIT_BUILD_INFO, OrbitBuildInfo } from './build-info.generated';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface OrbitPwaCaptureState {
  promptEvent: BeforeInstallPromptEvent | null;
  capturedAtMs: number | null;
  appInstalled: boolean;
  installedAtMs: number | null;
  listenerAttachedAtMs: number;
  baseURIAtHead: string;
  manifestBeforeAngular: { rel: string; attrHref: string | null; href: string } | null;
  headMutations: Array<{ atMs: number; type: string; rel: string; href: string | null }>;
  onPrompt: ((event: BeforeInstallPromptEvent) => void) | null;
  onInstalled: (() => void) | null;
}

declare global {
  interface Window {
    __orbitPwaCapture?: OrbitPwaCaptureState;
  }
}

export type PlatformKind = 'android-chrome' | 'ios-safari' | 'desktop-chromium' | 'other';

export interface PwaDiagnosticReport {
  readonly generatedAt: string;
  readonly currentUrl: string;
  readonly baseUri: string;
  readonly build: OrbitBuildInfo;
  readonly standalone: boolean;
  readonly platform: PlatformKind;
  readonly online: boolean;
  readonly manifest: {
    readonly declaredInHtml: boolean;
    readonly href: string | null;
    readonly reachable: boolean;
    readonly status: number | null;
    readonly id: string | null;
    readonly startUrl: string | null;
    readonly scope: string | null;
    readonly display: string | null;
    readonly iconCount: number;
    readonly hasMaskableIcon: boolean;
    readonly fetchError: string | null;
  };
  readonly serviceWorker: {
    readonly supported: boolean;
    readonly angularSwEnabled: boolean;
    readonly controllerActive: boolean;
    readonly controllerScriptUrl: string | null;
    readonly registrationCount: number;
    readonly registrations: ReadonlyArray<{
      readonly scope: string;
      readonly activeState: string | null;
      readonly waitingState: string | null;
    }>;
  };
  readonly installPrompt: {
    readonly eventCaptured: boolean;
    readonly capturedAtMs: number | null;
    readonly appInstalledEventFired: boolean;
    readonly lastOutcome: 'accepted' | 'dismissed' | null;
    readonly headMutationsObserved: number;
  };
  readonly update: {
    readonly updateAvailable: boolean;
    readonly deferred: boolean;
  };
  readonly capabilities: {
    readonly secureContext: boolean;
    readonly localStorage: boolean;
    readonly indexedDB: boolean;
    readonly broadcastChannel: boolean;
    readonly clipboard: boolean;
  };
  readonly observedFacts: readonly string[];
}

@Injectable({ providedIn: 'root' })
export class PwaService {
  private readonly swUpdate = inject(SwUpdate, { optional: true });

  private readonly _deferredPrompt = signal<BeforeInstallPromptEvent | null>(null);
  private readonly _isStandalone = signal<boolean>(this.detectStandalone());
  private readonly _isInstalled = signal<boolean>(false);
  private readonly _lastOutcome = signal<'accepted' | 'dismissed' | null>(null);
  private readonly _updateAvailable = signal<boolean>(false);
  private readonly _updateDeferred = signal<boolean>(false);
  private readonly _updateError = signal<string | null>(null);

  readonly buildInfo: OrbitBuildInfo = ORBIT_BUILD_INFO;
  readonly isStandalone = this._isStandalone.asReadonly();
  readonly isInstalled = computed(() => this._isStandalone() || this._isInstalled());
  readonly canPromptInstall = computed(() => this._deferredPrompt() !== null && !this.isInstalled());
  readonly lastOutcome = this._lastOutcome.asReadonly();
  readonly updateAvailable = this._updateAvailable.asReadonly();
  readonly updateDeferred = this._updateDeferred.asReadonly();
  readonly updateError = this._updateError.asReadonly();
  readonly platform = signal<PlatformKind>(this.detectPlatform()).asReadonly();

  constructor() {
    this.connectEarlyCapture();
    this.listenStandaloneChanges();
    this.listenUpdates();
  }

  async promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    const prompt = this._deferredPrompt();
    if (!prompt) return 'unavailable';

    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      this._lastOutcome.set(choice.outcome);
      if (choice.outcome === 'accepted') {
        this._deferredPrompt.set(null);
      }
      return choice.outcome;
    } catch {
      return 'unavailable';
    }
  }

  deferUpdate(): void {
    this._updateDeferred.set(true);
  }

  async applyUpdate(): Promise<void> {
    if (!this.swUpdate?.isEnabled) {
      if (typeof window !== 'undefined') window.location.reload();
      return;
    }
    try {
      await this.swUpdate.activateUpdate();
      window.location.reload();
    } catch (err) {
      this._updateError.set(
        err instanceof Error ? err.message : 'No se pudo aplicar la actualización.',
      );
    }
  }

  async checkForUpdates(): Promise<boolean> {
    if (!this.swUpdate?.isEnabled) return false;
    try {
      return await this.swUpdate.checkForUpdate();
    } catch {
      return false;
    }
  }

  getManualInstallGuidance(): { readonly title: string; readonly steps: readonly string[] } {
    switch (this.platform()) {
      case 'ios-safari':
        return {
          title: 'Instalar Orbit en iOS / iPadOS',
          steps: [
            'Abre el menú Compartir en la barra de Safari.',
            'Selecciona «Añadir a pantalla de inicio».',
            'Confirma con «Añadir» para abrir Orbit en modo independiente.',
          ],
        };
      case 'android-chrome':
        return {
          title: 'Instalar Orbit en Android',
          steps: [
            'Abre el menú del navegador (⋮) en la esquina superior derecha.',
            'Selecciona «Instalar aplicación» o «Añadir a pantalla de inicio».',
            'Confirma la instalación para ejecutar Orbit como aplicación independiente.',
          ],
        };
      case 'desktop-chromium':
        return {
          title: 'Instalar Orbit en escritorio',
          steps: [
            'Busca el icono de instalación en el extremo derecho de la barra de direcciones.',
            'También puedes abrir el menú del navegador y elegir «Instalar Orbit».',
          ],
        };
      default:
        return {
          title: 'Instalación de aplicación web',
          steps: [
            'Usa el menú de tu navegador y busca la opción «Instalar aplicación» o «Añadir a pantalla de inicio».',
          ],
        };
    }
  }

  async getDiagnosticReport(): Promise<PwaDiagnosticReport> {
    const capture = typeof window !== 'undefined' ? window.__orbitPwaCapture : undefined;
    const manifestLink =
      typeof document !== 'undefined'
        ? document.querySelector<HTMLLinkElement>('link[rel~="manifest"]')
        : null;
    const manifestHref = manifestLink?.href ?? capture?.manifestBeforeAngular?.href ?? null;

    let manifestReachable = false;
    let manifestStatus: number | null = null;
    let manifestJson: Record<string, unknown> | null = null;
    let manifestFetchError: string | null = null;

    if (manifestHref && typeof fetch === 'function') {
      try {
        const res = await fetch(manifestHref, { cache: 'no-cache' });
        manifestStatus = res.status;
        if (res.ok) {
          manifestReachable = true;
          manifestJson = (await res.json()) as Record<string, unknown>;
        } else {
          manifestFetchError = `HTTP ${res.status}`;
        }
      } catch (err) {
        manifestFetchError = err instanceof Error ? err.message : 'Error al obtener manifest';
      }
    }

    const icons = Array.isArray(manifestJson?.['icons'])
      ? (manifestJson['icons'] as Array<Record<string, unknown>>)
      : [];
    const hasMaskableIcon = icons.some(
      (i) => typeof i['purpose'] === 'string' && i['purpose'].includes('maskable'),
    );

    const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
    let registrations: Array<{
      scope: string;
      activeState: string | null;
      waitingState: string | null;
    }> = [];
    if (swSupported) {
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        registrations = regs.map((r) => ({
          scope: r.scope,
          activeState: r.active?.state ?? null,
          waitingState: r.waiting?.state ?? null,
        }));
      } catch {
        registrations = [];
      }
    }

    const observedFacts: string[] = [];
    if (this.isStandalone()) {
      observedFacts.push('Orbit se está ejecutando en modo standalone.');
    }
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      observedFacts.push('El contexto actual no es seguro (HTTPS o localhost).');
    }
    if (!manifestReachable) {
      observedFacts.push('No se pudo verificar el archivo manifest.webmanifest.');
    }
    if (swSupported && !navigator.serviceWorker.controller) {
      observedFacts.push(
        'No hay un Service Worker controlando esta página (esperado en ng serve de desarrollo o antes de la primera recarga).',
      );
    }
    if (!this.canPromptInstall() && !this.isStandalone()) {
      observedFacts.push(
        'El navegador aún no emitió beforeinstallprompt; esto depende de criterios internos del navegador y no puede forzarse desde JavaScript.',
      );
    }

    return {
      generatedAt: new Date().toISOString(),
      currentUrl: typeof window !== 'undefined' ? window.location.href : '',
      baseUri: typeof document !== 'undefined' ? document.baseURI : '',
      build: this.buildInfo,
      standalone: this.isStandalone(),
      platform: this.platform(),
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
      manifest: {
        declaredInHtml: manifestLink !== null,
        href: manifestHref,
        reachable: manifestReachable,
        status: manifestStatus,
        id: typeof manifestJson?.['id'] === 'string' ? manifestJson['id'] : null,
        startUrl:
          typeof manifestJson?.['start_url'] === 'string' ? manifestJson['start_url'] : null,
        scope: typeof manifestJson?.['scope'] === 'string' ? manifestJson['scope'] : null,
        display: typeof manifestJson?.['display'] === 'string' ? manifestJson['display'] : null,
        iconCount: icons.length,
        hasMaskableIcon,
        fetchError: manifestFetchError,
      },
      serviceWorker: {
        supported: swSupported,
        angularSwEnabled: Boolean(this.swUpdate?.isEnabled),
        controllerActive: swSupported && Boolean(navigator.serviceWorker.controller),
        controllerScriptUrl: swSupported ? (navigator.serviceWorker.controller?.scriptURL ?? null) : null,
        registrationCount: registrations.length,
        registrations,
      },
      installPrompt: {
        eventCaptured: Boolean(capture?.capturedAtMs !== null && capture?.capturedAtMs !== undefined),
        capturedAtMs: capture?.capturedAtMs ?? null,
        appInstalledEventFired: Boolean(capture?.appInstalled),
        lastOutcome: this._lastOutcome(),
        headMutationsObserved: capture?.headMutations.length ?? 0,
      },
      update: {
        updateAvailable: this._updateAvailable(),
        deferred: this._updateDeferred(),
      },
      capabilities: {
        secureContext: typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false,
        localStorage: typeof window !== 'undefined' && Boolean(window.localStorage),
        indexedDB: typeof window !== 'undefined' && 'indexedDB' in window,
        broadcastChannel: typeof window !== 'undefined' && 'BroadcastChannel' in window,
        clipboard: typeof navigator !== 'undefined' && Boolean(navigator.clipboard),
      },
      observedFacts,
    };
  }

  private connectEarlyCapture(): void {
    if (typeof window === 'undefined') return;
    const capture = window.__orbitPwaCapture;
    if (capture) {
      if (capture.promptEvent) {
        this._deferredPrompt.set(capture.promptEvent);
      }
      if (capture.appInstalled) {
        this._isInstalled.set(true);
      }
      capture.onPrompt = (event) => {
        this._deferredPrompt.set(event);
      };
      capture.onInstalled = () => {
        this._deferredPrompt.set(null);
        this._isInstalled.set(true);
      };
    } else {
      window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        this._deferredPrompt.set(event as BeforeInstallPromptEvent);
      });
      window.addEventListener('appinstalled', () => {
        this._deferredPrompt.set(null);
        this._isInstalled.set(true);
      });
    }
  }

  private listenStandaloneChanges(): void {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(display-mode: standalone)');
    mq.addEventListener?.('change', () => {
      this._isStandalone.set(this.detectStandalone());
    });
  }

  private listenUpdates(): void {
    if (!this.swUpdate?.isEnabled) return;
    this.swUpdate.versionUpdates
      .pipe(filter((evt): evt is VersionReadyEvent => evt.type === 'VERSION_READY'))
      .subscribe(() => {
        this._updateAvailable.set(true);
        this._updateDeferred.set(false);
      });
  }

  private detectStandalone(): boolean {
    if (typeof window === 'undefined') return false;
    const byMedia =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: window-controls-overlay)').matches;
    const byIos = Boolean((navigator as { standalone?: boolean }).standalone);
    return Boolean(byMedia || byIos);
  }

  private detectPlatform(): PlatformKind {
    if (typeof navigator === 'undefined') return 'other';
    const ua = navigator.userAgent;
    if (/iPad|iPhone|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua)) {
      return 'ios-safari';
    }
    if (/Android/i.test(ua) && /Chrome|EdgA|SamsungBrowser/i.test(ua)) {
      return 'android-chrome';
    }
    if (/Chrome|Edg/i.test(ua) && !/Android|Mobile/i.test(ua)) {
      return 'desktop-chromium';
    }
    return 'other';
  }
}
