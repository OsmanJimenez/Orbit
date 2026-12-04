import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { AtralumeButton } from '@osmanjimenez/atralume/button';
import { AtralumeIcon } from '@osmanjimenez/atralume/icon';
import { validateAppUrl } from '../../core/security/url-validator';
import { WorkspaceTab } from '../../features/workspace/workspace.models';
import { WorkspaceService } from '../../features/workspace/workspace.service';
import { AppBridgeService } from '../app-bridge/app-bridge.service';

@Component({
  selector: 'orb-application-frame',
  standalone: true,
  imports: [AtralumeButton, AtralumeIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="frame-host" [class.frame-host--active]="active()">
      <div #frameContainer class="frame-container"></div>

      @if (invalidUrl()) {
        <div class="frame-overlay" role="alert">
          <div class="frame-overlay__card">
            <atr-icon name="orbit-alert" class="frame-overlay__icon frame-overlay__icon--danger" />
            <h3>No se puede abrir {{ tab().app.name }} dentro de Orbit</h3>
            <p>La URL registrada no superó la validación de seguridad del contenedor.</p>
            <div class="frame-overlay__actions">
              <button atrButton appearance="outlined" size="small" (click)="closeTab()">
                Cerrar pestaña
              </button>
            </div>
          </div>
        </div>
      }

      @if (tab().state === 'initializing' && !invalidUrl()) {
        <div class="frame-overlay frame-overlay--loading" aria-live="polite">
          <div class="frame-overlay__card">
            <img
              [src]="tab().app.icon"
              [alt]="tab().app.name"
              class="frame-overlay__app-icon"
              width="40"
              height="40"
            />
            <h3>Abriendo {{ tab().app.name }}</h3>
            <p class="frame-overlay__sub">
              @if (slowLoadDetected()) {
                La aplicación está tardando más de lo habitual o podría restringir su ejecución embebida.
              } @else {
                Cargando instancia independiente en Orbit…
              }
            </p>
            @if (slowLoadDetected()) {
              <div class="frame-overlay__actions">
                <button atrButton appearance="filled" size="small" (click)="openExternal()">
                  <atr-icon name="orbit-external" />
                  Abrir externamente
                </button>
                <button atrButton appearance="outlined" size="small" (click)="reloadTab()">
                  <atr-icon name="orbit-refresh" />
                  Reintentar
                </button>
              </div>
            }
          </div>
        </div>
      }

      @if (tab().state === 'error') {
        <div class="frame-overlay" role="alert">
          <div class="frame-overlay__card">
            <atr-icon name="orbit-alert" class="frame-overlay__icon frame-overlay__icon--danger" />
            <h3>No fue posible cargar {{ tab().app.name }}</h3>
            <p>{{ tab().errorMessage || 'Ocurrió un error al cargar la aplicación embebida.' }}</p>
            <div class="frame-overlay__actions">
              <button atrButton appearance="filled" size="small" (click)="reloadTab()">
                <atr-icon name="orbit-refresh" />
                Reintentar
              </button>
              <button atrButton appearance="outlined" size="small" (click)="openExternal()">
                <atr-icon name="orbit-external" />
                Abrir externamente
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .frame-host {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      background: var(--orb-bg);
      visibility: hidden;
      opacity: 0;
      pointer-events: none;
      z-index: 1;
    }

    .frame-host--active {
      visibility: visible;
      opacity: 1;
      pointer-events: auto;
      z-index: 2;
    }

    .frame-container {
      width: 100%;
      height: 100%;
    }

    .frame-overlay {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 24px;
      background: var(--orb-bg);
      z-index: 5;
    }

    .frame-overlay__card {
      width: 100%;
      max-width: 420px;
      padding: 28px 24px;
      border-radius: var(--orb-radius-lg);
      background: var(--orb-surface);
      border: 1px solid var(--orb-border);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      box-shadow: var(--orb-shadow-sm);

      h3 {
        margin: 0;
        font-size: 1rem;
        font-weight: 600;
        color: var(--orb-text);
      }

      p {
        margin: 0;
        font-size: 0.875rem;
        color: var(--orb-text-secondary);
        line-height: 1.5;
      }
    }

    .frame-overlay__app-icon {
      border-radius: 10px;
    }

    .frame-overlay__icon--danger {
      width: 28px;
      height: 28px;
      color: var(--orb-danger);
    }

    .frame-overlay__actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      margin-top: 8px;
    }
  `,
})
export class ApplicationFrameComponent implements AfterViewInit, OnDestroy {
  private readonly workspace = inject(WorkspaceService);
  private readonly bridge = inject(AppBridgeService);

  readonly tab = input.required<WorkspaceTab>();
  readonly active = input<boolean>(false);

  private readonly containerRef = viewChild.required<ElementRef<HTMLDivElement>>('frameContainer');
  protected readonly slowLoadDetected = signal(false);
  protected readonly invalidUrl = signal(false);

  private iframeEl: HTMLIFrameElement | null = null;
  private slowTimer: ReturnType<typeof setTimeout> | null = null;
  private mountedAppId = '';
  private mountedInstanceId = '';

  ngAfterViewInit(): void {
    const currentTab = this.tab();
    this.mountedAppId = currentTab.appId;
    this.mountedInstanceId = currentTab.instanceId;

    const validation = validateAppUrl(currentTab.app.url);
    if (!validation.valid || !validation.normalizedUrl) {
      this.invalidUrl.set(true);
      return;
    }

    // Create iframe imperatively so sandbox/allow are set before src and Angular CD never mutates src
    const iframe = document.createElement('iframe');
    iframe.title = currentTab.app.name;
    iframe.style.display = 'block';
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = '0';
    iframe.style.background = 'var(--orb-bg)';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.loading = 'eager';

    const sandboxTokens = currentTab.app.iframePermissions.sandbox;
    if (sandboxTokens.length > 0) {
      iframe.setAttribute('sandbox', sandboxTokens.join(' '));
    }
    const allowTokens = currentTab.app.iframePermissions.allow;
    if (allowTokens.length > 0) {
      iframe.setAttribute('allow', allowTokens.join('; '));
    }

    iframe.addEventListener('load', () => this.onLoad());
    iframe.addEventListener('error', () => this.onError());

    iframe.src = validation.normalizedUrl;
    this.iframeEl = iframe;
    this.containerRef().nativeElement.appendChild(iframe);
    this.bridge.registerFrame(currentTab.appId, currentTab.app.origin, iframe);

    this.slowTimer = setTimeout(() => {
      if (this.tab().state === 'initializing') {
        this.slowLoadDetected.set(true);
      }
    }, 9000);
  }

  ngOnDestroy(): void {
    if (this.slowTimer) {
      clearTimeout(this.slowTimer);
    }
    if (this.iframeEl) {
      this.bridge.unregisterFrame(this.mountedAppId, this.iframeEl);
      this.iframeEl.remove();
      this.iframeEl = null;
    }
  }

  protected reloadTab(): void {
    this.workspace.reloadTab(this.tab().appId);
  }

  protected openExternal(): void {
    this.workspace.openExternally(this.tab().app);
  }

  protected closeTab(): void {
    this.workspace.closeTab(this.tab().appId);
  }

  private onLoad(): void {
    if (this.slowTimer) {
      clearTimeout(this.slowTimer);
      this.slowTimer = null;
    }
    this.slowLoadDetected.set(false);
    this.workspace.markFrameLoaded(this.mountedAppId, this.mountedInstanceId);
    this.bridge.notifyFrameLoaded(this.mountedAppId);
  }

  private onError(): void {
    this.workspace.markFrameError(
      this.mountedAppId,
      this.mountedInstanceId,
      'El navegador no pudo completar la carga del marco embebido.',
    );
  }
}
