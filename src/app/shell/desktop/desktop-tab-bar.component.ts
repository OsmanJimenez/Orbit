import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { AtralumeIconButton } from '@osmanjimenez/atralume/icon-button';
import { AtralumeIcon } from '@osmanjimenez/atralume/icon';
import { TAB_STATE_LABELS, WorkspaceTab } from '../../features/workspace/workspace.models';
import { WorkspaceService } from '../../features/workspace/workspace.service';

@Component({
  selector: 'orb-desktop-tab-bar',
  standalone: true,
  imports: [AtralumeIconButton, AtralumeIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="tabbar" aria-label="Barra de aplicaciones abiertas">
      <button
        type="button"
        class="tabbar__home"
        aria-label="Regresar al inicio de Orbit"
        title="Inicio de Orbit"
        (click)="workspace.goHome()"
      >
        <svg viewBox="0 0 64 64" fill="none" width="20" height="20" aria-hidden="true">
          <ellipse
            cx="32"
            cy="32"
            rx="25"
            ry="11.5"
            transform="rotate(-28 32 32)"
            stroke="currentColor"
            stroke-width="3.6"
            stroke-linecap="round"
          />
          <circle cx="32" cy="32" r="9.5" fill="currentColor" />
          <circle cx="51.2" cy="21.8" r="4.5" fill="var(--orb-accent)" />
        </svg>
        <span>Inicio</span>
      </button>

      <div class="tabbar__divider" aria-hidden="true"></div>

      <div class="tabbar__tabs" role="tablist" aria-label="Pestañas abiertas">
        @for (tab of workspace.tabs(); track tab.instanceId; let idx = $index; let count = $count) {
          <div
            class="tab"
            [class.tab--active]="workspace.activeSessionKey() === tab.sessionKey"
            [style.--tab-accent]="tab.app.accentColor"
          >
            <button
              type="button"
              role="tab"
              class="tab__select"
              [attr.aria-selected]="workspace.activeSessionKey() === tab.sessionKey"
              [title]="tab.title + (tab.tool ? ' (' + tab.app.name + ')' : '') + ' — ' + stateLabel(tab)"
              (click)="workspace.activateTab(tab.sessionKey)"
            >
              <span
                class="tab__dot"
                [attr.data-state]="tab.state"
                aria-hidden="true"
              ></span>
              <img [src]="tab.app.icon" [alt]="''" width="16" height="16" class="tab__icon" />
              <span class="tab__label">{{ tab.title }}</span>
            </button>

            @if (count > 1) {
              <div class="tab__reorder">
                @if (idx > 0) {
                  <button
                    type="button"
                    class="tab__mini-btn"
                    [attr.aria-label]="'Mover ' + tab.title + ' a la izquierda'"
                    title="Mover a la izquierda"
                    (click)="workspace.moveTab(tab.sessionKey, 'left')"
                  >
                    <atr-icon name="orbit-chevron-left" />
                  </button>
                }
                @if (idx < count - 1) {
                  <button
                    type="button"
                    class="tab__mini-btn"
                    [attr.aria-label]="'Mover ' + tab.title + ' a la derecha'"
                    title="Mover a la derecha"
                    (click)="workspace.moveTab(tab.sessionKey, 'right')"
                  >
                    <atr-icon name="orbit-chevron-right" />
                  </button>
                }
              </div>
            }

            <button
              type="button"
              class="tab__close"
              [attr.aria-label]="'Cerrar ' + tab.title"
              title="Cerrar pestaña"
              (click)="requestCloseTab.emit(tab.sessionKey)"
            >
              <atr-icon name="orbit-close" />
            </button>
          </div>
        }

        <button
          atrIconButton
          type="button"
          class="tabbar__add"
          aria-label="Abrir otra aplicación"
          title="Abrir otra aplicación"
          (click)="workspace.goHome()"
        >
          <atr-icon name="orbit-plus" />
        </button>
      </div>

      <div class="tabbar__controls">
        @if (workspace.closedHistory().length > 0) {
          <button
            atrIconButton
            type="button"
            aria-label="Reabrir última pestaña cerrada"
            title="Reabrir última pestaña cerrada"
            (click)="workspace.restoreLastClosedTab()"
          >
            <atr-icon name="orbit-undo" />
          </button>
        }

        @if (workspace.activeTab(); as active) {
          <button
            atrIconButton
            type="button"
            [attr.aria-label]="'Recargar ' + active.title"
            title="Recargar aplicación"
            (click)="requestReloadTab.emit(active.sessionKey)"
          >
            <atr-icon name="orbit-refresh" />
          </button>

          <button
            atrIconButton
            type="button"
            [attr.aria-label]="'Abrir ' + active.title + ' en nueva ventana'"
            title="Abrir externamente"
            (click)="workspace.openExternally(active.launchUrl)"
          >
            <atr-icon name="orbit-external" />
          </button>
        }

        <button
          atrIconButton
          type="button"
          aria-label="Paleta de comandos"
          title="Buscar (Ctrl+K)"
          (click)="openCommandPalette.emit()"
        >
          <atr-icon name="orbit-search" />
        </button>

        <button
          atrIconButton
          type="button"
          aria-label="Activar modo inmersivo"
          title="Modo inmersivo"
          (click)="workspace.toggleImmersive()"
        >
          <atr-icon name="orbit-maximize" />
        </button>
      </div>
    </nav>
  `,
  styles: `
    .tabbar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: var(--orb-topbar-height);
      background: var(--orb-surface);
      border-bottom: 1px solid var(--orb-border);
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 0 10px;
      z-index: 30;
    }

    .tabbar__home {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      height: 32px;
      padding: 0 10px;
      border-radius: var(--orb-radius-sm);
      border: 1px solid transparent;
      background: transparent;
      color: var(--orb-text);
      font-family: inherit;
      font-size: 0.8125rem;
      font-weight: 600;
      cursor: pointer;
      flex-shrink: 0;

      &:hover {
        background: var(--orb-surface-subtle);
      }
    }

    .tabbar__divider {
      width: 1px;
      height: 20px;
      background: var(--orb-border-strong);
      flex-shrink: 0;
    }

    .tabbar__tabs {
      flex: 1;
      min-width: 0;
      display: flex;
      align-items: center;
      gap: 4px;
      overflow-x: auto;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .tab {
      position: relative;
      display: inline-flex;
      align-items: center;
      height: 32px;
      max-width: 220px;
      border-radius: var(--orb-radius-sm);
      border: 1px solid transparent;
      background: transparent;
      flex-shrink: 0;
      transition: background var(--orb-duration-fast) var(--orb-ease),
        border-color var(--orb-duration-fast) var(--orb-ease);

      &:hover {
        background: var(--orb-surface-subtle);
      }

      &:hover .tab__reorder {
        display: inline-flex;
      }
    }

    .tab--active {
      background: var(--orb-bg);
      border-color: var(--orb-border-strong);

      &::after {
        content: '';
        position: absolute;
        left: 10px;
        right: 10px;
        bottom: -1px;
        height: 2px;
        border-radius: 2px;
        background: var(--tab-accent, var(--orb-accent));
      }
    }

    .tab__select {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      height: 100%;
      padding: 0 8px 0 10px;
      border: 0;
      background: transparent;
      color: var(--orb-text-secondary);
      font-family: inherit;
      font-size: 0.8125rem;
      font-weight: 500;
      cursor: pointer;
      min-width: 0;
    }

    .tab--active .tab__select {
      color: var(--orb-text);
    }

    .tab__dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--orb-text-muted);
      flex-shrink: 0;

      &[data-state='active'],
      &[data-state='ready'] {
        background: var(--tab-accent, var(--orb-success));
      }

      &[data-state='busy'],
      &[data-state='dirty'] {
        background: var(--orb-warning);
      }

      &[data-state='error'] {
        background: var(--orb-danger);
      }
    }

    .tab__icon {
      border-radius: 4px;
      flex-shrink: 0;
    }

    .tab__label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .tab__reorder {
      display: none;
      align-items: center;
    }

    .tab__mini-btn,
    .tab__close {
      display: inline-grid;
      place-items: center;
      width: 22px;
      height: 22px;
      margin-right: 2px;
      border: 0;
      border-radius: 5px;
      background: transparent;
      color: var(--orb-text-muted);
      cursor: pointer;

      &:hover {
        background: var(--orb-surface-hover);
        color: var(--orb-text);
      }

      atr-icon {
        width: 13px;
        height: 13px;
      }
    }

    .tabbar__add {
      width: 30px !important;
      height: 30px !important;
      min-width: 30px !important;
      min-height: 30px !important;
      flex-shrink: 0;
    }

    .tabbar__controls {
      display: flex;
      align-items: center;
      gap: 2px;
      flex-shrink: 0;
      padding-left: 4px;
      border-left: 1px solid var(--orb-border);
    }

    @media (max-width: 767px) {
      .tabbar {
        display: none;
      }
    }
  `,
})
export class DesktopTabBarComponent {
  protected readonly workspace = inject(WorkspaceService);

  readonly openCommandPalette = output<void>();
  readonly requestCloseTab = output<string>();
  readonly requestReloadTab = output<string>();

  protected stateLabel(tab: WorkspaceTab): string {
    return TAB_STATE_LABELS[tab.state];
  }
}
