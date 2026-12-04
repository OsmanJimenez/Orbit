import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { TuiRoot } from '@taiga-ui/core';
import { AtralumeButton } from '@osmanjimenez/atralume/button';
import { AtralumeIcon } from '@osmanjimenez/atralume/icon';
import { PwaService } from './core/pwa/pwa.service';
import { OrbitApp, ProductTool } from './core/registry/app-registry.models';
import { AppRegistryService } from './core/registry/app-registry.service';
import { AppDetailDrawerComponent } from './features/catalog/app-detail-drawer.component';
import { CatalogViewComponent } from './features/catalog/catalog-view.component';
import { CommandPaletteComponent } from './features/search/command-palette.component';
import { SettingsModalComponent } from './features/settings/settings-modal.component';
import { WorkspaceStageComponent } from './features/workspace/workspace-stage.component';
import { WorkspaceService } from './features/workspace/workspace.service';
import { DesktopTabBarComponent } from './shell/desktop/desktop-tab-bar.component';
import { MobileWorkspaceBarComponent } from './shell/mobile/mobile-workspace-bar.component';
import { SessionSwitcherComponent } from './shell/mobile/session-switcher.component';

interface PendingConfirmation {
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly onConfirm: () => void;
}

@Component({
  selector: 'orb-root',
  standalone: true,
  imports: [
    TuiRoot,
    AtralumeButton,
    AtralumeIcon,
    CatalogViewComponent,
    WorkspaceStageComponent,
    DesktopTabBarComponent,
    MobileWorkspaceBarComponent,
    SessionSwitcherComponent,
    CommandPaletteComponent,
    AppDetailDrawerComponent,
    SettingsModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tui-root>
      <div class="orbit-app">
        <!-- Catalog stays mounted in DOM; hidden cleanly when workspace is active -->
        <div
          class="catalog-layer"
          [class.catalog-layer--hidden]="workspace.viewMode() === 'workspace'"
          [attr.aria-hidden]="workspace.viewMode() === 'workspace'"
        >
          <orb-catalog-view
            (inspectApp)="inspectedApp.set($event)"
            (openSettings)="settingsOpen.set(true)"
            (openCommandPalette)="paletteOpen.set(true)"
            (requestCloseTab)="handleCloseTab($event)"
          />
        </div>

        <!-- Workspace bars (shown only in workspace mode and non-immersive) -->
        @if (workspace.viewMode() === 'workspace' && !workspace.immersive()) {
          <orb-desktop-tab-bar
            (openCommandPalette)="paletteOpen.set(true)"
            (requestCloseTab)="handleCloseTab($event)"
            (requestReloadTab)="handleReloadTab($event)"
          />

          <orb-mobile-workspace-bar
            (openSwitcher)="switcherOpen.set(true)"
            (requestReloadTab)="handleReloadTab($event)"
          />
        }

        <!-- Always-mounted iframe stage: never destroyed when switching views -->
        <orb-workspace-stage />

        <!-- Accessible exit control for immersive mode -->
        @if (workspace.viewMode() === 'workspace' && workspace.immersive()) {
          <button
            type="button"
            class="immersive-exit"
            aria-label="Salir del modo inmersivo y mostrar barra de Orbit"
            (click)="workspace.exitImmersive()"
          >
            <atr-icon name="orbit-minimize" />
            <span>Orbit</span>
          </button>
        }

        <!-- Non-intrusive PWA update toast (never auto-reloads open apps) -->
        @if (pwa.updateAvailable() && !pwa.updateDeferred()) {
          <aside class="update-toast" role="status" aria-live="polite">
            <div class="update-toast__copy">
              <strong>Nueva versión de Orbit lista</strong>
              <span>
                @if (workspace.hasOpenTabs()) {
                  Aplicarla recargará el contenedor y tus {{ workspace.openCount() }} pestañas abiertas.
                } @else {
                  Actualiza para cargar la versión más reciente.
                }
              </span>
            </div>
            <div class="update-toast__actions">
              <button atrButton appearance="filled" size="small" type="button" (click)="pwa.applyUpdate()">
                Actualizar
              </button>
              <button atrButton appearance="text" size="small" type="button" (click)="pwa.deferUpdate()">
                Después
              </button>
            </div>
          </aside>
        }

        <!-- Overlays -->
        <orb-command-palette
          [open]="paletteOpen()"
          (close)="paletteOpen.set(false)"
          (openSettings)="settingsOpen.set(true)"
        />

        <orb-session-switcher
          [open]="switcherOpen()"
          (close)="switcherOpen.set(false)"
          (requestCloseTab)="handleCloseTab($event)"
        />

        <orb-app-detail-drawer
          [app]="inspectedApp()"
          [isOpen]="inspectedApp() ? workspace.openProductIds().has(inspectedApp()!.id) : false"
          (close)="inspectedApp.set(null)"
          (openApp)="onOpenFromDrawer($event)"
          (openTool)="onOpenToolFromDrawer($event)"
        />

        <orb-settings-modal
          [open]="settingsOpen()"
          (close)="settingsOpen.set(false)"
        />

        <!-- Destructive action confirmation dialog -->
        @if (confirmation(); as conf) {
          <div class="confirm-backdrop" (click)="confirmation.set(null)" role="presentation">
            <div
              class="confirm-dialog"
              role="alertdialog"
              aria-modal="true"
              [attr.aria-label]="conf.title"
              (click)="$event.stopPropagation()"
            >
              <h3>{{ conf.title }}</h3>
              <p>{{ conf.message }}</p>
              <div class="confirm-dialog__actions">
                <button atrButton appearance="outlined" size="small" type="button" (click)="confirmation.set(null)">
                  Cancelar
                </button>
                <button atrButton appearance="filled" size="small" type="button" (click)="confirmPending()">
                  {{ conf.confirmLabel }}
                </button>
              </div>
            </div>
          </div>
        }
      </div>
    </tui-root>
  `,
  styles: `
    .orbit-app {
      position: relative;
      width: 100%;
      height: 100vh;
      height: 100dvh;
      overflow: hidden;
    }

    .catalog-layer {
      position: relative;
      width: 100%;
      height: 100%;
      z-index: 5;
    }

    .catalog-layer--hidden {
      visibility: hidden;
      pointer-events: none;
    }

    .immersive-exit {
      position: fixed;
      top: max(10px, env(safe-area-inset-top, 10px));
      right: 12px;
      z-index: 45;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 32px;
      padding: 0 11px;
      border-radius: 999px;
      border: 1px solid var(--orb-border-strong);
      background: color-mix(in srgb, var(--orb-surface) 88%, transparent);
      backdrop-filter: blur(10px);
      color: var(--orb-text);
      font-family: inherit;
      font-size: 0.78125rem;
      font-weight: 500;
      box-shadow: var(--orb-shadow-md);
      cursor: pointer;
      opacity: 0.82;
      transition: opacity var(--orb-duration-fast) var(--orb-ease);

      &:hover,
      &:focus-visible {
        opacity: 1;
      }
    }

    .update-toast {
      position: fixed;
      right: 16px;
      bottom: calc(16px + env(safe-area-inset-bottom, 0px));
      z-index: 50;
      max-width: 390px;
      padding: 14px 16px;
      border-radius: var(--orb-radius-md);
      background: var(--orb-surface);
      border: 1px solid var(--orb-border-strong);
      box-shadow: var(--orb-shadow-lg);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .update-toast__copy {
      display: flex;
      flex-direction: column;
      gap: 2px;

      strong {
        font-size: 0.875rem;
        color: var(--orb-text);
      }

      span {
        font-size: 0.8125rem;
        color: var(--orb-text-secondary);
      }
    }

    .update-toast__actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }

    .confirm-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(8, 12, 20, 0.56);
      backdrop-filter: blur(4px);
      z-index: 80;
      display: grid;
      place-items: center;
      padding: 16px;
    }

    .confirm-dialog {
      width: 100%;
      max-width: 400px;
      padding: 20px;
      border-radius: var(--orb-radius-lg);
      background: var(--orb-surface);
      border: 1px solid var(--orb-border-strong);
      box-shadow: var(--orb-shadow-lg);
      display: flex;
      flex-direction: column;
      gap: 10px;

      h3 {
        margin: 0;
        font-size: 1rem;
        font-weight: 600;
      }

      p {
        margin: 0;
        font-size: 0.875rem;
        color: var(--orb-text-secondary);
        line-height: 1.5;
      }
    }

    .confirm-dialog__actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 6px;
    }
  `,
})
export class AppComponent implements OnInit {
  protected readonly registry = inject(AppRegistryService);
  protected readonly workspace = inject(WorkspaceService);
  protected readonly pwa = inject(PwaService);

  protected readonly paletteOpen = signal(false);
  protected readonly switcherOpen = signal(false);
  protected readonly settingsOpen = signal(false);
  protected readonly inspectedApp = signal<OrbitApp | null>(null);
  protected readonly confirmation = signal<PendingConfirmation | null>(null);

  ngOnInit(): void {
    void this.registry.load();
  }

  protected onOpenFromDrawer(app: OrbitApp): void {
    this.inspectedApp.set(null);
    this.workspace.openApp(app);
  }

  protected onOpenToolFromDrawer(event: { readonly app: OrbitApp; readonly tool: ProductTool }): void {
    this.inspectedApp.set(null);
    this.workspace.openTool(event.app, event.tool);
  }

  protected handleCloseTab(sessionKey: string): void {
    const check = this.workspace.requiresCloseConfirmation(sessionKey);
    if (check.confirm) {
      this.confirmation.set({
        title: '¿Cerrar aplicación?',
        message: `${check.reason} Si cierras esta pestaña, podría perderse el trabajo temporal no guardado.`,
        confirmLabel: 'Cerrar de todas formas',
        onConfirm: () => this.workspace.closeTab(sessionKey),
      });
      return;
    }
    this.workspace.closeTab(sessionKey);
  }

  protected handleReloadTab(sessionKey: string): void {
    const tab = this.workspace.tabs().find((t) => t.sessionKey === sessionKey);
    if (!tab) return;
    this.confirmation.set({
      title: `¿Recargar ${tab.title}?`,
      message:
        'Recargar creará una nueva instancia limpia y puede descartar trabajo temporal que no haya sido guardado dentro de la aplicación.',
      confirmLabel: 'Recargar instancia',
      onConfirm: () => this.workspace.reloadTab(sessionKey),
    });
  }

  protected confirmPending(): void {
    const current = this.confirmation();
    this.confirmation.set(null);
    current?.onConfirm();
  }

  @HostListener('document:keydown', ['$event'])
  protected onGlobalKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.paletteOpen.update((v) => !v);
      return;
    }
    if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'f') {
      if (this.workspace.viewMode() === 'workspace') {
        event.preventDefault();
        this.workspace.toggleImmersive();
      }
    }
  }
}
