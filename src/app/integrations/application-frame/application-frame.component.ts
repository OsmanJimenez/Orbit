import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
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
      <!--
        Explicit static security profiles satisfy Angular NG0910 without dynamic
        bindings on sandbox/allow/referrerpolicy and enforce least privilege.
      -->
      @if (trustedUrl(); as url) {
        @switch (securityProfile()) {
          @case ('standard-tool') {
            <iframe
              #frameEl
              class="frame-el"
              [src]="url"
              [title]="frameTitle()"
              sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals"
              allow="clipboard-read; clipboard-write"
              referrerpolicy="strict-origin-when-cross-origin"
              (load)="onLoad()"
              (error)="onError()"
            ></iframe>
          }
          @case ('media-studio') {
            <iframe
              #frameEl
              class="frame-el"
              [src]="url"
              [title]="frameTitle()"
              sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals"
              allow="autoplay; fullscreen"
              referrerpolicy="strict-origin-when-cross-origin"
              (load)="onLoad()"
              (error)="onError()"
            ></iframe>
          }
          @case ('interactive-app') {
            <iframe
              #frameEl
              class="frame-el"
              [src]="url"
              [title]="frameTitle()"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals"
              allow="clipboard-read; clipboard-write"
              referrerpolicy="strict-origin-when-cross-origin"
              (load)="onLoad()"
              (error)="onError()"
            ></iframe>
          }
          @case ('spatial-explorer') {
            <iframe
              #frameEl
              class="frame-el"
              [src]="url"
              [title]="frameTitle()"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
              allow="fullscreen; geolocation; gyroscope; accelerometer"
              referrerpolicy="strict-origin-when-cross-origin"
              (load)="onLoad()"
              (error)="onError()"
            ></iframe>
          }
          @default {
            <iframe
              #frameEl
              class="frame-el"
              [src]="url"
              [title]="frameTitle()"
              sandbox="allow-scripts"
              referrerpolicy="no-referrer"
              (load)="onLoad()"
              (error)="onError()"
            ></iframe>
          }
        }
      } @else {
        <div class="frame-overlay" role="alert">
          <div class="frame-overlay__card">
            <atr-icon name="orbit-alert" class="frame-overlay__icon frame-overlay__icon--danger" />
            <h3>No se puede abrir {{ tab().title }} dentro de Orbit</h3>
            <p>La URL registrada no superó la validación de seguridad del contenedor.</p>
            <div class="frame-overlay__actions">
              <button atrButton appearance="outlined" size="small" type="button" (click)="closeTab()">
                Cerrar pestaña
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Non-blocking loading / timeout status strip (never hides a working app indefinitely) -->
      @if ((tab().state === 'initializing' || tab().state === 'timeout') && !bannerDismissed() && trustedUrl()) {
        <div
          class="load-strip"
          [class.load-strip--timeout]="tab().state === 'timeout'"
          role="status"
          aria-live="polite"
        >
          <div class="load-strip__info">
            <img [src]="tab().app.icon" [alt]="''" width="18" height="18" class="load-strip__icon" />
            @if (tab().state === 'timeout') {
              <span>
                <strong>{{ tab().title }}</strong> tarda más de lo esperado o no confirma su carga.
              </span>
            } @else {
              <span>Cargando <strong>{{ tab().title }}</strong>…</span>
            }
          </div>
          <div class="load-strip__actions">
            @if (tab().state === 'timeout') {
              <button atrButton appearance="outlined" size="small" type="button" (click)="openExternal()">
                <atr-icon name="orbit-external" />
                Abrir externamente
              </button>
              <button atrButton appearance="outlined" size="small" type="button" (click)="reloadTab()">
                <atr-icon name="orbit-refresh" />
                Reintentar
              </button>
            }
            <button atrButton appearance="text" size="small" type="button" (click)="bannerDismissed.set(true)">
              Ocultar
            </button>
          </div>
        </div>
      }

      @if (tab().state === 'error') {
        <div class="frame-overlay" role="alert">
          <div class="frame-overlay__card">
            <atr-icon name="orbit-alert" class="frame-overlay__icon frame-overlay__icon--danger" />
            <h3>No fue posible cargar {{ tab().title }}</h3>
            <p>{{ tab().errorMessage || 'Ocurrió un error al cargar la aplicación embebida.' }}</p>
            <div class="frame-overlay__actions">
              <button atrButton appearance="filled" size="small" type="button" (click)="reloadTab()">
                <atr-icon name="orbit-refresh" />
                Reintentar
              </button>
              <button atrButton appearance="outlined" size="small" type="button" (click)="openExternal()">
                <atr-icon name="orbit-external" />
                Abrir externamente
              </button>
              <button atrButton appearance="text" size="small" type="button" (click)="closeTab()">
                Cerrar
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

    .frame-el {
      display: block;
      width: 100%;
      height: 100%;
      border: 0;
      background: var(--orb-bg);
    }

    .load-strip {
      position: absolute;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      max-width: calc(100% - 24px);
      z-index: 6;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      padding: 8px 12px;
      border-radius: var(--orb-radius-md);
      background: color-mix(in srgb, var(--orb-surface) 94%, transparent);
      backdrop-filter: blur(10px);
      border: 1px solid var(--orb-border-strong);
      box-shadow: var(--orb-shadow-md);
      font-size: 0.8125rem;
      color: var(--orb-text);
    }

    .load-strip--timeout {
      border-color: var(--orb-warning);
    }

    .load-strip__info {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .load-strip__icon {
      border-radius: 4px;
      flex-shrink: 0;
    }

    .load-strip__actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .frame-overlay {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 24px;
      background: var(--orb-bg);
      z-index: 7;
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
export class ApplicationFrameComponent implements OnInit, OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly workspace = inject(WorkspaceService);
  private readonly bridge = inject(AppBridgeService);

  readonly tab = input.required<WorkspaceTab>();
  readonly active = input<boolean>(false);

  private readonly frameRef = viewChild<ElementRef<HTMLIFrameElement>>('frameEl');
  protected readonly bannerDismissed = signal(false);

  // Primitive-memoized signals guarantee SafeResourceUrl is created ONCE per launchUrl
  private readonly launchUrl = computed(() => this.tab().launchUrl);
  protected readonly securityProfile = computed(() => this.tab().securityProfile);
  protected readonly frameTitle = computed(() => this.tab().title);

  protected readonly trustedUrl = computed<SafeResourceUrl | null>(() => {
    const validation = validateAppUrl(this.launchUrl());
    if (!validation.valid || !validation.normalizedUrl) {
      return null;
    }
    return this.sanitizer.bypassSecurityTrustResourceUrl(validation.normalizedUrl);
  });

  private slowTimer: ReturnType<typeof setTimeout> | null = null;
  private registeredEl: HTMLIFrameElement | null = null;
  private mountedSessionKey = '';
  private mountedInstanceId = '';

  constructor() {
    effect(() => {
      const el = this.frameRef()?.nativeElement ?? null;
      const currentTab = this.tab();
      if (el && el !== this.registeredEl) {
        if (this.registeredEl) {
          this.bridge.unregisterFrame(this.mountedSessionKey, this.registeredEl);
        }
        this.registeredEl = el;
        this.mountedSessionKey = currentTab.sessionKey;
        this.mountedInstanceId = currentTab.instanceId;
        this.bridge.registerFrame(currentTab.sessionKey, currentTab.app.origin, el);
      }
    });
  }

  ngOnInit(): void {
    const initial = this.tab();
    this.mountedSessionKey = initial.sessionKey;
    this.mountedInstanceId = initial.instanceId;

    this.slowTimer = setTimeout(() => {
      this.workspace.markFrameTimeout(this.mountedSessionKey, this.mountedInstanceId);
    }, 6500);
  }

  ngOnDestroy(): void {
    if (this.slowTimer) {
      clearTimeout(this.slowTimer);
    }
    if (this.registeredEl) {
      this.bridge.unregisterFrame(this.mountedSessionKey, this.registeredEl);
      this.registeredEl = null;
    }
  }

  protected onLoad(): void {
    if (this.slowTimer) {
      clearTimeout(this.slowTimer);
      this.slowTimer = null;
    }
    this.bannerDismissed.set(true);
    this.workspace.markFrameLoaded(this.mountedSessionKey, this.mountedInstanceId);
    this.bridge.notifyFrameLoaded(this.mountedSessionKey);
  }

  protected onError(): void {
    if (this.slowTimer) {
      clearTimeout(this.slowTimer);
      this.slowTimer = null;
    }
    this.workspace.markFrameError(
      this.mountedSessionKey,
      this.mountedInstanceId,
      'El navegador no pudo completar la carga del marco embebido.',
    );
  }

  protected reloadTab(): void {
    this.workspace.reloadTab(this.tab().sessionKey);
  }

  protected openExternal(): void {
    this.workspace.openExternally(this.tab().launchUrl);
  }

  protected closeTab(): void {
    this.workspace.closeTab(this.tab().sessionKey);
  }
}
