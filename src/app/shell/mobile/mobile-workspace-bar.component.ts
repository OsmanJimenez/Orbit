import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { AtralumeIconButton } from '@osmanjimenez/atralume/icon-button';
import { AtralumeIcon } from '@osmanjimenez/atralume/icon';
import { TAB_STATE_LABELS } from '../../features/workspace/workspace.models';
import { WorkspaceService } from '../../features/workspace/workspace.service';

@Component({
  selector: 'orb-mobile-workspace-bar',
  standalone: true,
  imports: [AtralumeIconButton, AtralumeIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="mbar" aria-label="Navegación móvil de Orbit">
      <button
        atrIconButton
        type="button"
        aria-label="Regresar al inicio de Orbit"
        (click)="workspace.goHome()"
      >
        <atr-icon name="orbit-home" />
      </button>

      @if (workspace.activeTab(); as active) {
        <button
          type="button"
          class="mbar__active"
          aria-label="Abrir selector de sesiones abiertas"
          (click)="openSwitcher.emit()"
        >
          <img [src]="active.app.icon" [alt]="''" width="20" height="20" class="mbar__icon" />
          <div class="mbar__meta">
            <span class="mbar__name">{{ active.title }}</span>
            <span class="mbar__state">{{ stateLabel(active.state) }}</span>
          </div>
        </button>
      }

      <button
        type="button"
        class="mbar__count"
        [attr.aria-label]="'Selector de aplicaciones (' + workspace.openCount() + ' abiertas)'"
        (click)="openSwitcher.emit()"
      >
        <span class="orb-mono">{{ workspace.openCount() }}</span>
      </button>

      <div class="mbar__more-wrap">
        <button
          atrIconButton
          type="button"
          aria-label="Más acciones de la aplicación"
          [attr.aria-expanded]="menuOpen()"
          (click)="menuOpen.set(!menuOpen())"
        >
          <atr-icon name="orbit-more" />
        </button>

        @if (menuOpen() && workspace.activeTab(); as active) {
          <div class="mbar__menu" role="menu">
            <button
              type="button"
              role="menuitem"
              (click)="menuOpen.set(false); requestReloadTab.emit(active.sessionKey)"
            >
              <atr-icon name="orbit-refresh" />
              Recargar
            </button>
            <button
              type="button"
              role="menuitem"
              (click)="menuOpen.set(false); workspace.openExternally(active.launchUrl)"
            >
              <atr-icon name="orbit-external" />
              Abrir externamente
            </button>
            <button
              type="button"
              role="menuitem"
              (click)="menuOpen.set(false); workspace.toggleImmersive()"
            >
              <atr-icon name="orbit-maximize" />
              Modo inmersivo
            </button>
          </div>
        }
      </div>
    </nav>
  `,
  styles: `
    .mbar {
      display: none;
    }

    @media (max-width: 767px) {
      .mbar {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        height: calc(var(--orb-mobile-bar-height) + env(safe-area-inset-bottom, 0px));
        padding: 0 10px env(safe-area-inset-bottom, 0px);
        background: var(--orb-surface);
        border-top: 1px solid var(--orb-border);
        display: flex;
        align-items: center;
        gap: 6px;
        z-index: 30;
      }

      .mbar__active {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 6px 8px;
        border: 0;
        border-radius: var(--orb-radius-sm);
        background: var(--orb-surface-subtle);
        color: var(--orb-text);
        text-align: left;
        cursor: pointer;
      }

      .mbar__icon {
        border-radius: 5px;
        flex-shrink: 0;
      }

      .mbar__meta {
        min-width: 0;
        display: flex;
        flex-direction: column;
        line-height: 1.15;
      }

      .mbar__name {
        font-size: 0.84375rem;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .mbar__state {
        font-size: 0.6875rem;
        color: var(--orb-text-muted);
      }

      .mbar__count {
        min-width: 32px;
        height: 32px;
        padding: 0 8px;
        border-radius: 8px;
        border: 1.5px solid var(--orb-text-secondary);
        background: transparent;
        color: var(--orb-text);
        font-size: 0.8125rem;
        font-weight: 600;
        display: inline-grid;
        place-items: center;
        cursor: pointer;
      }

      .mbar__more-wrap {
        position: relative;
      }

      .mbar__menu {
        position: absolute;
        right: 0;
        bottom: calc(100% + 8px);
        min-width: 196px;
        padding: 6px;
        border-radius: var(--orb-radius-md);
        background: var(--orb-surface);
        border: 1px solid var(--orb-border-strong);
        box-shadow: var(--orb-shadow-lg);
        display: flex;
        flex-direction: column;
        gap: 2px;

        button {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 10px 12px;
          border: 0;
          border-radius: var(--orb-radius-sm);
          background: transparent;
          color: var(--orb-text);
          font-family: inherit;
          font-size: 0.875rem;
          text-align: left;
          cursor: pointer;

          &:hover {
            background: var(--orb-surface-subtle);
          }
        }
      }
    }
  `,
})
export class MobileWorkspaceBarComponent {
  protected readonly workspace = inject(WorkspaceService);
  protected readonly menuOpen = signal(false);

  readonly openSwitcher = output<void>();
  readonly requestReloadTab = output<string>();

  protected stateLabel(state: keyof typeof TAB_STATE_LABELS): string {
    return TAB_STATE_LABELS[state];
  }
}
