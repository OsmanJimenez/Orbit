import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';
import { AtralumeButton } from '@osmanjimenez/atralume/button';
import { AtralumeIconButton } from '@osmanjimenez/atralume/icon-button';
import { AtralumeIcon } from '@osmanjimenez/atralume/icon';
import {
  COMPATIBILITY_LABELS,
  OrbitApp,
} from '../../core/registry/app-registry.models';

@Component({
  selector: 'orb-app-detail-drawer',
  standalone: true,
  imports: [AtralumeButton, AtralumeIconButton, AtralumeIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (app(); as item) {
      <div class="backdrop" (click)="close.emit()" role="presentation">
        <aside
          class="drawer"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="'Detalles de ' + item.name"
          (click)="$event.stopPropagation()"
        >
          <div class="drawer__header">
            <div class="drawer__identity">
              <img [src]="item.icon" [alt]="''" width="36" height="36" class="drawer__icon" />
              <div>
                <h2 class="drawer__title">{{ item.name }}</h2>
                <p class="drawer__subtitle">{{ item.tagline }}</p>
              </div>
            </div>
            <button atrIconButton type="button" aria-label="Cerrar detalles" (click)="close.emit()">
              <atr-icon name="orbit-close" />
            </button>
          </div>

          <div class="drawer__scroll">
            @if (item.cover) {
              <div class="drawer__cover">
                <img [src]="item.cover" [alt]="'Portada de ' + item.name" />
              </div>
            }

            <div class="drawer__cta-row">
              <button atrButton appearance="filled" type="button" (click)="openApp.emit(item)">
                {{ isOpen() ? 'Ir a sesión abierta' : 'Abrir en Orbit' }}
              </button>
              <a
                atrButton
                appearance="outlined"
                [href]="item.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <atr-icon name="orbit-external" />
                Sitio original
              </a>
            </div>

            <section class="drawer__section">
              <h3>Descripción</h3>
              <p>{{ item.description }}</p>
            </section>

            @if (item.capabilities.length > 0) {
              <section class="drawer__section">
                <h3>Capacidades principales</h3>
                <ul class="drawer__list">
                  @for (cap of item.capabilities; track cap) {
                    <li>{{ cap }}</li>
                  }
                </ul>
              </section>
            }

            @if (item.actions.length > 0) {
              <section class="drawer__section">
                <h3>Acciones frecuentes</h3>
                <div class="drawer__chips">
                  @for (act of item.actions; track act.id) {
                    <button
                      type="button"
                      class="drawer__action-chip"
                      (click)="openApp.emit(item)"
                    >
                      {{ act.name }}
                    </button>
                  }
                </div>
              </section>
            }

            <section class="drawer__section">
              <h3>Compatibilidad con Orbit</h3>
              <div class="drawer__compat">
                <span class="drawer__compat-badge" [attr.data-compat]="item.compatibility">
                  {{ compatibilityLabel(item.compatibility) }}
                </span>
                @if (item.compatibilityNote) {
                  <p class="drawer__compat-note">{{ item.compatibilityNote }}</p>
                }
              </div>
            </section>

            <section class="drawer__section drawer__meta">
              <div>
                <span class="drawer__meta-label">Origen</span>
                <span class="orb-mono drawer__meta-val">{{ item.origin }}</span>
              </div>
              @if (item.repositoryUrl) {
                <div>
                  <span class="drawer__meta-label">Repositorio</span>
                  <a
                    class="drawer__link"
                    [href]="item.repositoryUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Ver código fuente
                    <atr-icon name="orbit-external" />
                  </a>
                </div>
              }
            </section>
          </div>
        </aside>
      </div>
    }
  `,
  styles: `
    .backdrop {
      position: fixed;
      inset: 0;
      background: rgba(8, 12, 20, 0.54);
      backdrop-filter: blur(4px);
      z-index: 60;
      display: flex;
      justify-content: flex-end;
    }

    .drawer {
      width: 100%;
      max-width: 460px;
      height: 100%;
      background: var(--orb-surface);
      border-left: 1px solid var(--orb-border);
      display: flex;
      flex-direction: column;
      box-shadow: var(--orb-shadow-lg);
    }

    .drawer__header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 20px 20px 16px;
      border-bottom: 1px solid var(--orb-border);
    }

    .drawer__identity {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .drawer__icon {
      border-radius: 10px;
      flex-shrink: 0;
    }

    .drawer__title {
      margin: 0;
      font-size: 1.125rem;
      font-weight: 600;
      color: var(--orb-text);
    }

    .drawer__subtitle {
      margin: 2px 0 0;
      font-size: 0.8125rem;
      color: var(--orb-text-secondary);
    }

    .drawer__scroll {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .drawer__cover {
      border-radius: var(--orb-radius-md);
      overflow: hidden;
      border: 1px solid var(--orb-border);
      aspect-ratio: 16 / 9;

      img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .drawer__cta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }

    .drawer__section {
      display: flex;
      flex-direction: column;
      gap: 8px;

      h3 {
        margin: 0;
        font-size: 0.8125rem;
        font-weight: 600;
        color: var(--orb-text-muted);
      }

      p {
        margin: 0;
        font-size: 0.875rem;
        color: var(--orb-text-secondary);
        line-height: 1.55;
      }
    }

    .drawer__list {
      margin: 0;
      padding-left: 18px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 0.875rem;
      color: var(--orb-text-secondary);
    }

    .drawer__chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .drawer__action-chip {
      padding: 6px 12px;
      border-radius: var(--orb-radius-sm);
      border: 1px solid var(--orb-border-strong);
      background: var(--orb-surface-subtle);
      color: var(--orb-text);
      font-size: 0.8125rem;
      cursor: pointer;

      &:hover {
        background: var(--orb-surface-hover);
      }
    }

    .drawer__compat {
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: flex-start;
    }

    .drawer__compat-badge {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.78125rem;
      font-weight: 500;
      background: var(--orb-surface-subtle);
      color: var(--orb-text);

      &[data-compat='compatible'] {
        background: var(--orb-success-soft);
        color: var(--orb-success);
      }

      &[data-compat='compatible_with_limitations'] {
        background: var(--orb-warning-soft);
        color: var(--orb-warning);
      }
    }

    .drawer__compat-note {
      font-size: 0.8125rem !important;
    }

    .drawer__meta {
      padding-top: 12px;
      border-top: 1px solid var(--orb-border);
      gap: 12px;

      > div {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        font-size: 0.8125rem;
      }
    }

    .drawer__meta-label {
      color: var(--orb-text-muted);
    }

    .drawer__meta-val {
      color: var(--orb-text-secondary);
      font-size: 0.78125rem;
    }

    .drawer__link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: var(--orb-accent);
      text-decoration: none;
      font-weight: 500;

      &:hover {
        text-decoration: underline;
      }
    }
  `,
})
export class AppDetailDrawerComponent {
  readonly app = input<OrbitApp | null>(null);
  readonly isOpen = input<boolean>(false);

  readonly close = output<void>();
  readonly openApp = output<OrbitApp>();

  protected compatibilityLabel(status: OrbitApp['compatibility']): string {
    return COMPATIBILITY_LABELS[status];
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.app()) {
      this.close.emit();
    }
  }
}
