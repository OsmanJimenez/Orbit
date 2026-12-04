import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { AtralumeButton } from '@osmanjimenez/atralume/button';
import { AtralumeIconButton } from '@osmanjimenez/atralume/icon-button';
import { AtralumeIcon } from '@osmanjimenez/atralume/icon';
import { PreferencesService } from '../../core/configuration/preferences.service';
import {
  COMPATIBILITY_LABELS,
  INSTANCE_POLICY_LABELS,
  OrbitApp,
  ProductTool,
} from '../../core/registry/app-registry.models';
import { SearchService } from '../search/search.service';
import { WorkspaceService } from '../workspace/workspace.service';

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
          [attr.aria-label]="'Ficha de ' + item.name"
          [style.--sheet-accent]="item.accentColor"
          (click)="$event.stopPropagation()"
        >
          <div class="drawer__header">
            <div class="drawer__identity">
              <img [src]="item.icon" [alt]="''" width="38" height="38" class="drawer__icon" />
              <div>
                <h2 class="drawer__title">{{ item.name }}</h2>
                <p class="drawer__subtitle">{{ item.tagline }}</p>
              </div>
            </div>
            <button atrIconButton type="button" aria-label="Cerrar ficha" (click)="close.emit()">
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
                {{ isOpen() ? 'Ir a sesión abierta' : 'Abrir producto completo' }}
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

            <!-- Dynamic Tools & Groups Section -->
            @if (item.tools.length > 0) {
              <section class="drawer__section">
                <div class="drawer__tools-head">
                  <h3>Herramientas ({{ item.tools.length }})</h3>
                  <span class="drawer__policy-pill">{{ policyLabel(item.launch.instancePolicy) }}</span>
                </div>

                @if (item.tools.length > 4) {
                  <div class="drawer__search">
                    <atr-icon name="orbit-search" class="drawer__search-icon" />
                    <input
                      type="search"
                      class="drawer__search-input"
                      [placeholder]="'Buscar en ' + item.name + '…'"
                      [attr.aria-label]="'Buscar herramientas de ' + item.name"
                      [value]="toolQuery()"
                      (input)="onToolQuery($event)"
                    />
                  </div>
                }

                @if (toolQuery().trim()) {
                  <div class="tool-list">
                    @for (hit of filteredTools(); track hit.id) {
                      <div class="tool-row">
                        <button
                          type="button"
                          class="tool-row__main"
                          (click)="launchTool(item, hit.tool)"
                        >
                          <div class="tool-row__top">
                            <span class="tool-row__name">{{ hit.tool.name }}</span>
                            @if (workspace.openSessionKeys().has(hit.tool.key)) {
                              <span class="tool-row__open-dot" title="Sesión abierta"></span>
                            }
                            @if (hit.tool.executable) {
                              <span class="tool-row__badge">Directa</span>
                            }
                          </div>
                          <span class="tool-row__desc">{{ hit.tool.description }}</span>
                        </button>
                        <button
                          atrIconButton
                          type="button"
                          [class.tool-row__fav--active]="preferences.isFavoriteTool(hit.tool.key)"
                          [attr.aria-label]="'Favorito ' + hit.tool.name"
                          (click)="preferences.toggleFavoriteTool(hit.tool.key)"
                        >
                          <atr-icon
                            [name]="preferences.isFavoriteTool(hit.tool.key) ? 'orbit-star-filled' : 'orbit-star'"
                          />
                        </button>
                      </div>
                    } @empty {
                      <p class="drawer__empty-tools">Sin herramientas que coincidan con «{{ toolQuery() }}».</p>
                    }
                  </div>
                } @else {
                  @for (group of item.groups; track group.id) {
                    <div class="tool-group">
                      <h4 class="tool-group__title">{{ group.name }}</h4>
                      <div class="tool-list">
                        @for (tool of group.tools; track tool.id) {
                          <div class="tool-row">
                            <button
                              type="button"
                              class="tool-row__main"
                              (click)="launchTool(item, tool)"
                            >
                              <div class="tool-row__top">
                                <span class="tool-row__name">{{ tool.name }}</span>
                                @if (workspace.openSessionKeys().has(tool.key)) {
                                  <span class="tool-row__open-dot" title="Sesión abierta"></span>
                                }
                                @if (tool.executable) {
                                  <span class="tool-row__badge">Directa</span>
                                }
                              </div>
                              <span class="tool-row__desc">{{ tool.description }}</span>
                            </button>
                            <button
                              atrIconButton
                              type="button"
                              [class.tool-row__fav--active]="preferences.isFavoriteTool(tool.key)"
                              [attr.aria-label]="'Favorito ' + tool.name"
                              (click)="preferences.toggleFavoriteTool(tool.key)"
                            >
                              <atr-icon
                                [name]="preferences.isFavoriteTool(tool.key) ? 'orbit-star-filled' : 'orbit-star'"
                              />
                            </button>
                          </div>
                        }
                      </div>
                    </div>
                  }
                }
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
              <div>
                <span class="drawer__meta-label">Perfil de seguridad</span>
                <span class="orb-mono drawer__meta-val">{{ item.launch.securityProfile }}</span>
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
      background: rgba(8, 12, 20, 0.56);
      backdrop-filter: blur(4px);
      z-index: 60;
      display: flex;
      justify-content: flex-end;
    }

    .drawer {
      width: 100%;
      max-width: 520px;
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
      gap: 10px;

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

    .drawer__tools-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }

    .drawer__policy-pill {
      font-size: 0.72rem;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--orb-surface-subtle);
      color: var(--orb-text-secondary);
      border: 1px solid var(--orb-border);
    }

    .drawer__search {
      position: relative;
      display: flex;
      align-items: center;
    }

    .drawer__search-icon {
      position: absolute;
      left: 10px;
      color: var(--orb-text-muted);
      pointer-events: none;
    }

    .drawer__search-input {
      width: 100%;
      height: 36px;
      padding: 0 12px 0 34px;
      border-radius: var(--orb-radius-sm);
      border: 1px solid var(--orb-border-strong);
      background: var(--orb-bg);
      color: var(--orb-text);
      font-family: inherit;
      font-size: 0.84375rem;

      &:focus {
        outline: none;
        border-color: var(--orb-accent);
      }
    }

    .tool-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .tool-group__title {
      margin: 6px 0 0;
      font-size: 0.78125rem;
      font-weight: 600;
      color: var(--orb-text-secondary);
    }

    .tool-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .tool-row {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 10px;
      border-radius: var(--orb-radius-sm);
      border: 1px solid var(--orb-border);
      background: var(--orb-bg);
      transition: border-color var(--orb-duration-fast) var(--orb-ease);

      &:hover {
        border-color: var(--orb-border-strong);
      }
    }

    .tool-row__main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 0;
      border: 0;
      background: transparent;
      text-align: left;
      color: inherit;
      cursor: pointer;
    }

    .tool-row__top {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .tool-row__name {
      font-size: 0.84375rem;
      font-weight: 600;
      color: var(--orb-text);
    }

    .tool-row__open-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--sheet-accent, var(--orb-success));
    }

    .tool-row__badge {
      font-size: 0.6875rem;
      padding: 1px 6px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--sheet-accent, var(--orb-accent)) 14%, transparent);
      color: var(--orb-text);
    }

    .tool-row__desc {
      font-size: 0.78125rem;
      color: var(--orb-text-secondary);
      line-height: 1.35;
    }

    .tool-row__fav--active {
      color: #f59e0b !important;
    }

    .drawer__empty-tools {
      font-size: 0.8125rem;
      color: var(--orb-text-muted);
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
      gap: 10px;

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
  protected readonly preferences = inject(PreferencesService);
  protected readonly workspace = inject(WorkspaceService);
  private readonly search = inject(SearchService);

  readonly app = input<OrbitApp | null>(null);
  readonly isOpen = input<boolean>(false);

  readonly close = output<void>();
  readonly openApp = output<OrbitApp>();
  readonly openTool = output<{ readonly app: OrbitApp; readonly tool: ProductTool }>();

  protected readonly toolQuery = signal('');

  protected readonly filteredTools = computed(() => {
    const current = this.app();
    if (!current) return [];
    return this.search.searchProductTools(current, this.toolQuery());
  });

  constructor() {
    effect(() => {
      if (this.app()) {
        this.toolQuery.set('');
      }
    });
  }

  protected onToolQuery(event: Event): void {
    this.toolQuery.set((event.target as HTMLInputElement).value);
  }

  protected launchTool(app: OrbitApp, tool: ProductTool): void {
    this.openTool.emit({ app, tool });
  }

  protected compatibilityLabel(status: OrbitApp['compatibility']): string {
    return COMPATIBILITY_LABELS[status];
  }

  protected policyLabel(policy: OrbitApp['launch']['instancePolicy']): string {
    return INSTANCE_POLICY_LABELS[policy];
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.app()) {
      this.close.emit();
    }
  }
}
