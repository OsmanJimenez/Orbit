import { ChangeDetectionStrategy, Component, HostListener, inject, input, output } from '@angular/core';
import { AtralumeButton } from '@osmanjimenez/atralume/button';
import { AtralumeIconButton } from '@osmanjimenez/atralume/icon-button';
import { AtralumeIcon } from '@osmanjimenez/atralume/icon';
import { TAB_STATE_LABELS } from '../../features/workspace/workspace.models';
import { WorkspaceService } from '../../features/workspace/workspace.service';

@Component({
  selector: 'orb-session-switcher',
  standalone: true,
  imports: [AtralumeButton, AtralumeIconButton, AtralumeIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="switcher"
        role="dialog"
        aria-modal="true"
        aria-label="Selector de aplicaciones abiertas"
      >
        <header class="switcher__head">
          <div>
            <h2>Aplicaciones abiertas</h2>
            <span class="orb-mono switcher__count">{{ workspace.openCount() }} en memoria</span>
          </div>
          <button atrIconButton type="button" aria-label="Cerrar selector" (click)="close.emit()">
            <atr-icon name="orbit-close" />
          </button>
        </header>

        <div class="switcher__grid">
          @for (tab of workspace.tabs(); track tab.instanceId) {
            <article
              class="scard"
              [class.scard--active]="workspace.activeSessionKey() === tab.sessionKey"
              [style.--scard-accent]="tab.app.accentColor"
            >
              <div class="scard__top">
                <div class="scard__id">
                  <img [src]="tab.app.icon" [alt]="''" width="20" height="20" />
                  <span>{{ tab.title }}</span>
                </div>
                <button
                  type="button"
                  class="scard__close"
                  [attr.aria-label]="'Cerrar ' + tab.title"
                  (click)="requestCloseTab.emit(tab.sessionKey)"
                >
                  <atr-icon name="orbit-close" />
                </button>
              </div>

              <button
                type="button"
                class="scard__cover"
                [attr.aria-label]="'Cambiar a ' + tab.title"
                (click)="selectTab(tab.sessionKey)"
              >
                @if (tab.app.cover) {
                  <img [src]="tab.app.cover" [alt]="''" />
                }
                <span class="scard__state">{{ stateLabel(tab.state) }}</span>
              </button>
            </article>
          }
        </div>

        <footer class="switcher__foot">
          <button atrButton appearance="filled" type="button" (click)="openAnotherApp()">
            <atr-icon name="orbit-plus" />
            Abrir otra aplicación
          </button>
          <button atrButton appearance="outlined" type="button" (click)="close.emit()">
            Volver
          </button>
        </footer>
      </div>
    }
  `,
  styles: `
    .switcher {
      position: fixed;
      inset: 0;
      background: var(--orb-bg);
      z-index: 55;
      display: flex;
      flex-direction: column;
      padding-top: env(safe-area-inset-top, 0px);
      padding-bottom: env(safe-area-inset-bottom, 0px);
    }

    .switcher__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      border-bottom: 1px solid var(--orb-border);
      background: var(--orb-surface);

      h2 {
        margin: 0;
        font-size: 1rem;
        font-weight: 600;
      }
    }

    .switcher__count {
      font-size: 0.75rem;
      color: var(--orb-text-muted);
    }

    .switcher__grid {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 14px;
      align-content: start;
    }

    .scard {
      border-radius: var(--orb-radius-md);
      background: var(--orb-surface);
      border: 1px solid var(--orb-border-strong);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .scard--active {
      border-color: var(--scard-accent, var(--orb-accent));
      box-shadow: 0 0 0 1px var(--scard-accent, var(--orb-accent));
    }

    .scard__top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 10px;
      border-bottom: 1px solid var(--orb-border);
    }

    .scard__id {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.84375rem;
      font-weight: 600;

      img {
        border-radius: 5px;
      }
    }

    .scard__close {
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--orb-text-muted);
      display: grid;
      place-items: center;
      cursor: pointer;

      &:hover {
        background: var(--orb-surface-hover);
        color: var(--orb-text);
      }
    }

    .scard__cover {
      position: relative;
      padding: 0;
      border: 0;
      background: var(--orb-surface-subtle);
      aspect-ratio: 16 / 9;
      width: 100%;
      cursor: pointer;
      overflow: hidden;

      img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .scard__state {
      position: absolute;
      left: 8px;
      bottom: 8px;
      padding: 3px 8px;
      border-radius: 999px;
      background: rgba(11, 15, 23, 0.8);
      color: #f8fafc;
      font-size: 0.72rem;
    }

    .switcher__foot {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px;
      border-top: 1px solid var(--orb-border);
      background: var(--orb-surface);
    }
  `,
})
export class SessionSwitcherComponent {
  protected readonly workspace = inject(WorkspaceService);

  readonly open = input<boolean>(false);
  readonly close = output<void>();
  readonly requestCloseTab = output<string>();

  protected selectTab(appId: string): void {
    this.workspace.activateTab(appId);
    this.close.emit();
  }

  protected openAnotherApp(): void {
    this.workspace.goHome();
    this.close.emit();
  }

  protected stateLabel(state: keyof typeof TAB_STATE_LABELS): string {
    return TAB_STATE_LABELS[state];
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) {
      this.close.emit();
    }
  }
}
