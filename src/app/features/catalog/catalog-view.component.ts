import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { AtralumeButton } from '@osmanjimenez/atralume/button';
import { AtralumeIconButton } from '@osmanjimenez/atralume/icon-button';
import { AtralumeIcon } from '@osmanjimenez/atralume/icon';
import { PreferencesService } from '../../core/configuration/preferences.service';
import { PwaService } from '../../core/pwa/pwa.service';
import {
  APP_CATEGORIES,
  AppCategory,
  OrbitApp,
} from '../../core/registry/app-registry.models';
import { AppRegistryService } from '../../core/registry/app-registry.service';
import { SearchService } from '../search/search.service';
import { WorkspaceService } from '../workspace/workspace.service';
import { AppCardComponent } from './app-card.component';

@Component({
  selector: 'orb-catalog-view',
  standalone: true,
  imports: [AtralumeButton, AtralumeIconButton, AtralumeIcon, AppCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="catalog-shell">
      <header class="header">
        <div class="header__inner">
          <div class="brand">
            <svg
              class="brand__mark"
              viewBox="0 0 64 64"
              fill="none"
              width="28"
              height="28"
              aria-hidden="true"
            >
              <ellipse
                cx="32"
                cy="32"
                rx="25"
                ry="11.5"
                transform="rotate(-28 32 32)"
                stroke="currentColor"
                stroke-width="3.4"
                stroke-linecap="round"
              />
              <circle cx="32" cy="32" r="9.5" fill="currentColor" />
              <circle cx="51.2" cy="21.8" r="4.4" fill="var(--orb-accent)" />
            </svg>
            <div class="brand__text">
              <span class="brand__name">Orbit</span>
              <span class="brand__tagline">All your tools. One orbit.</span>
            </div>
          </div>

          <div class="search-wrap" role="search">
            <atr-icon name="orbit-search" class="search-wrap__icon" />
            <input
              type="search"
              class="search-wrap__input"
              placeholder="Buscar aplicación o capacidad (ej. unir PDF, cortar vídeo)…"
              aria-label="Buscar aplicaciones o capacidades"
              [value]="query()"
              (input)="onSearchInput($event)"
            />
            @if (query()) {
              <button
                type="button"
                class="search-wrap__clear"
                aria-label="Limpiar búsqueda"
                (click)="query.set('')"
              >
                <atr-icon name="orbit-close" />
              </button>
            } @else {
              <button
                type="button"
                class="search-wrap__kbd-btn"
                aria-label="Abrir paleta de comandos"
                (click)="openCommandPalette.emit()"
              >
                <span class="orb-kbd">Ctrl K</span>
              </button>
            }
          </div>

          <div class="header__actions">
            @if (!preferences.online()) {
              <span class="offline-pill" title="Sin conexión a internet">
                <atr-icon name="orbit-wifi-off" />
                <span>Sin conexión</span>
              </span>
            }

            @if (workspace.hasOpenTabs()) {
              <button
                atrButton
                appearance="filled"
                size="small"
                type="button"
                (click)="workspace.returnToWorkspace()"
              >
                <atr-icon name="orbit-layers" />
                <span>Abiertas ({{ workspace.openCount() }})</span>
              </button>
            }

            @if (pwa.canPromptInstall()) {
              <button
                atrButton
                appearance="outlined"
                size="small"
                type="button"
                class="header__install-btn"
                (click)="pwa.promptInstall()"
              >
                <atr-icon name="orbit-download" />
                <span>Instalar</span>
              </button>
            }

            <button
              atrIconButton
              type="button"
              [attr.aria-label]="themeLabel()"
              [title]="themeLabel()"
              (click)="preferences.cycleTheme()"
            >
              <atr-icon [name]="themeIcon()" />
            </button>

            <button
              atrIconButton
              type="button"
              aria-label="Configuración y diagnóstico PWA"
              title="Configuración"
              (click)="openSettings.emit()"
            >
              <atr-icon name="orbit-settings" />
            </button>
          </div>
        </div>
      </header>

      <main class="catalog-main">
        <div class="catalog-container">
          @if (registry.status() === 'error') {
            <section class="state-banner state-banner--error" role="alert">
              <atr-icon name="orbit-alert" />
              <div class="state-banner__copy">
                <strong>No se pudo cargar el catálogo de aplicaciones</strong>
                <p>{{ registry.loadError() }}</p>
              </div>
              <button atrButton appearance="outlined" size="small" (click)="registry.load()">
                Reintentar
              </button>
            </section>
          }

          <!-- Continuity: Open Sessions -->
          @if (workspace.hasOpenTabs() && !query()) {
            <section class="section" aria-label="Aplicaciones abiertas">
              <div class="section__head">
                <h2 class="section__title">Sesiones activas</h2>
                <span class="section__meta orb-mono">{{ workspace.openCount() }} abiertas</span>
              </div>
              <div class="sessions-strip">
                @for (tab of workspace.tabs(); track tab.instanceId) {
                  <div class="session-chip" [style.--chip-accent]="tab.app.accentColor">
                    <button
                      type="button"
                      class="session-chip__main"
                      (click)="workspace.activateTab(tab.appId)"
                    >
                      <span class="session-chip__dot" aria-hidden="true"></span>
                      <img [src]="tab.app.icon" [alt]="''" width="20" height="20" class="session-chip__icon" />
                      <span class="session-chip__name">{{ tab.app.name }}</span>
                    </button>
                    <button
                      type="button"
                      class="session-chip__close"
                      [attr.aria-label]="'Cerrar ' + tab.app.name"
                      (click)="requestCloseTab.emit(tab.appId)"
                    >
                      <atr-icon name="orbit-close" />
                    </button>
                  </div>
                }
              </div>
            </section>
          }

          <!-- Continuity: Restore Previous Session -->
          @if (workspace.restorableSession(); as prev) {
            @if (!query()) {
              <section class="restore-banner" aria-label="Continuar sesión anterior">
                <div class="restore-banner__info">
                  <strong>Continuar sesión anterior</strong>
                  <p>
                    {{ prev.apps.length }}
                    {{ prev.apps.length === 1 ? 'aplicación registrada' : 'aplicaciones registradas' }}:
                    {{ joinAppNames(prev.apps) }}. Se cargarán como nuevas instancias.
                  </p>
                </div>
                <div class="restore-banner__actions">
                  <button
                    atrButton
                    appearance="filled"
                    size="small"
                    type="button"
                    (click)="workspace.restoreSavedSession()"
                  >
                    Restaurar pestañas
                  </button>
                  <button
                    atrButton
                    appearance="text"
                    size="small"
                    type="button"
                    (click)="workspace.dismissSavedSession()"
                  >
                    Descartar
                  </button>
                </div>
              </section>
            }
          }

          <!-- Favorites strip (only when non-empty and not searching) -->
          @if (favoriteApps().length > 0 && !query() && selectedCategory() === 'all') {
            <section class="section" aria-label="Aplicaciones favoritas">
              <div class="section__head">
                <h2 class="section__title">Favoritas</h2>
              </div>
              <div class="quick-strip">
                @for (app of favoriteApps(); track app.id) {
                  <button
                    type="button"
                    class="quick-pill"
                    [class.quick-pill--open]="workspace.openAppIds().has(app.id)"
                    (click)="workspace.openApp(app)"
                  >
                    <img [src]="app.icon" [alt]="''" width="22" height="22" />
                    <span>{{ app.name }}</span>
                  </button>
                }
              </div>
            </section>
          }

          <!-- Recents strip (only when non-empty and not searching) -->
          @if (recentApps().length > 0 && !query() && selectedCategory() === 'all') {
            <section class="section" aria-label="Aplicaciones recientes">
              <div class="section__head">
                <h2 class="section__title">Recientes</h2>
              </div>
              <div class="quick-strip">
                @for (app of recentApps(); track app.id) {
                  <button
                    type="button"
                    class="quick-pill"
                    [class.quick-pill--open]="workspace.openAppIds().has(app.id)"
                    (click)="workspace.openApp(app)"
                  >
                    <img [src]="app.icon" [alt]="''" width="22" height="22" />
                    <span>{{ app.name }}</span>
                  </button>
                }
              </div>
            </section>
          }

          <!-- Full Catalog Section -->
          <section class="section" aria-label="Catálogo de aplicaciones">
            <div class="catalog-toolbar">
              <div class="categories" role="tablist" aria-label="Filtrar por categoría">
                <button
                  type="button"
                  role="tab"
                  class="cat-chip"
                  [class.cat-chip--active]="selectedCategory() === 'all'"
                  [attr.aria-selected]="selectedCategory() === 'all'"
                  (click)="selectedCategory.set('all')"
                >
                  Todas
                </button>
                @for (cat of visibleCategories(); track cat.id) {
                  <button
                    type="button"
                    role="tab"
                    class="cat-chip"
                    [class.cat-chip--active]="selectedCategory() === cat.id"
                    [attr.aria-selected]="selectedCategory() === cat.id"
                    (click)="selectedCategory.set(cat.id)"
                  >
                    {{ cat.label }}
                  </button>
                }
              </div>

              <span class="catalog-count orb-mono">
                {{ filteredResults().length }}
                {{ filteredResults().length === 1 ? 'aplicación' : 'aplicaciones' }}
              </span>
            </div>

            @if (filteredResults().length > 0) {
              <div
                class="app-grid"
                [class.app-grid--compact]="preferences.cardDensity() === 'compact'"
              >
                @for (match of filteredResults(); track match.app.id) {
                  <orb-app-card
                    [app]="match.app"
                    [isOpen]="workspace.openAppIds().has(match.app.id)"
                    [isFavorite]="preferences.favoriteSet().has(match.app.id)"
                    [density]="preferences.cardDensity()"
                    [matchedAction]="match.matchedAction"
                    (open)="workspace.openApp($event)"
                    (toggleFavorite)="preferences.toggleFavorite($event)"
                    (inspect)="inspectApp.emit($event)"
                  />
                }
              </div>
            } @else if (registry.status() === 'ready') {
              <div class="empty-results">
                <h3>Sin resultados para «{{ query() }}»</h3>
                <p>Prueba buscando por nombre o por una acción como «unir PDF», «cortar vídeo» o «Markdown».</p>
                <button
                  atrButton
                  appearance="outlined"
                  size="small"
                  type="button"
                  (click)="resetFilters()"
                >
                  Mostrar todo el catálogo
                </button>
              </div>
            }
          </section>
        </div>
      </main>
    </div>
  `,
  styles: `
    .catalog-shell {
      display: flex;
      flex-direction: column;
      height: 100vh;
      height: 100dvh;
      background: var(--orb-bg);
    }

    .header {
      flex-shrink: 0;
      border-bottom: 1px solid var(--orb-border);
      background: var(--orb-surface);
      padding-top: env(safe-area-inset-top, 0px);
    }

    .header__inner {
      max-width: 1400px;
      margin: 0 auto;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      gap: 20px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }

    .brand__mark {
      width: 28px;
      height: 28px;
      color: var(--orb-text);
    }

    .brand__text {
      display: flex;
      flex-direction: column;
      line-height: 1.15;
    }

    .brand__name {
      font-size: 1rem;
      font-weight: 600;
      letter-spacing: -0.015em;
      color: var(--orb-text);
    }

    .brand__tagline {
      font-size: 0.72rem;
      color: var(--orb-text-muted);
    }

    .search-wrap {
      flex: 1;
      max-width: 560px;
      margin: 0 auto;
      position: relative;
      display: flex;
      align-items: center;
    }

    .search-wrap__icon {
      position: absolute;
      left: 12px;
      color: var(--orb-text-muted);
      pointer-events: none;
    }

    .search-wrap__input {
      width: 100%;
      height: 40px;
      padding: 0 72px 0 38px;
      border-radius: 10px;
      border: 1px solid var(--orb-border-strong);
      background: var(--orb-bg);
      color: var(--orb-text);
      font-family: inherit;
      font-size: 0.875rem;
      transition: border-color var(--orb-duration-fast) var(--orb-ease),
        box-shadow var(--orb-duration-fast) var(--orb-ease);

      &::placeholder {
        color: var(--orb-text-muted);
      }

      &:focus {
        outline: none;
        border-color: var(--orb-accent);
        box-shadow: 0 0 0 3px var(--orb-accent-soft);
      }
    }

    .search-wrap__clear,
    .search-wrap__kbd-btn {
      position: absolute;
      right: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 0;
      background: transparent;
      color: var(--orb-text-muted);
      cursor: pointer;
      padding: 4px;
      border-radius: 6px;

      &:hover {
        color: var(--orb-text);
      }
    }

    .header__actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .offline-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--orb-warning-soft);
      color: var(--orb-warning);
      font-size: 0.78125rem;
      font-weight: 500;
    }

    .catalog-main {
      flex: 1;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: 24px 24px calc(40px + env(safe-area-inset-bottom, 0px));
    }

    .catalog-container {
      max-width: 1400px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 28px;
    }

    .section {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .section__head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }

    .section__title {
      margin: 0;
      font-size: 0.9375rem;
      font-weight: 600;
      color: var(--orb-text);
    }

    .section__meta {
      font-size: 0.78125rem;
      color: var(--orb-text-muted);
    }

    .sessions-strip,
    .quick-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .session-chip {
      display: inline-flex;
      align-items: center;
      border-radius: 10px;
      background: var(--orb-surface);
      border: 1px solid var(--orb-border-strong);
      overflow: hidden;
    }

    .session-chip__main {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 10px 7px 12px;
      border: 0;
      background: transparent;
      color: var(--orb-text);
      font-family: inherit;
      font-size: 0.84375rem;
      font-weight: 500;
      cursor: pointer;

      &:hover {
        background: var(--orb-surface-subtle);
      }
    }

    .session-chip__dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--chip-accent, var(--orb-success));
    }

    .session-chip__icon {
      border-radius: 5px;
    }

    .session-chip__close {
      display: inline-grid;
      place-items: center;
      width: 30px;
      height: 34px;
      border: 0;
      border-left: 1px solid var(--orb-border);
      background: transparent;
      color: var(--orb-text-muted);
      cursor: pointer;

      &:hover {
        background: var(--orb-surface-hover);
        color: var(--orb-text);
      }

      atr-icon {
        width: 14px;
        height: 14px;
      }
    }

    .quick-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 12px;
      border-radius: 10px;
      border: 1px solid var(--orb-border);
      background: var(--orb-surface);
      color: var(--orb-text);
      font-family: inherit;
      font-size: 0.84375rem;
      font-weight: 500;
      cursor: pointer;
      transition: background var(--orb-duration-fast) var(--orb-ease),
        border-color var(--orb-duration-fast) var(--orb-ease);

      &:hover {
        background: var(--orb-surface-subtle);
        border-color: var(--orb-border-strong);
      }

      img {
        border-radius: 6px;
      }
    }

    .quick-pill--open {
      border-color: var(--orb-accent);
    }

    .restore-banner,
    .state-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
      padding: 14px 18px;
      border-radius: var(--orb-radius-md);
      background: var(--orb-surface);
      border: 1px solid var(--orb-border-strong);
    }

    .state-banner--error {
      border-color: var(--orb-danger);
      background: var(--orb-danger-soft);
      color: var(--orb-danger);
    }

    .restore-banner__info,
    .state-banner__copy {
      display: flex;
      flex-direction: column;
      gap: 2px;

      strong {
        font-size: 0.875rem;
        color: var(--orb-text);
      }

      p {
        margin: 0;
        font-size: 0.8125rem;
        color: var(--orb-text-secondary);
      }
    }

    .restore-banner__actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .catalog-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }

    .categories {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }

    .cat-chip {
      height: 32px;
      padding: 0 13px;
      border-radius: 999px;
      border: 1px solid var(--orb-border);
      background: var(--orb-surface);
      color: var(--orb-text-secondary);
      font-family: inherit;
      font-size: 0.8125rem;
      font-weight: 500;
      cursor: pointer;
      transition: background var(--orb-duration-fast) var(--orb-ease),
        color var(--orb-duration-fast) var(--orb-ease),
        border-color var(--orb-duration-fast) var(--orb-ease);

      &:hover {
        background: var(--orb-surface-subtle);
        color: var(--orb-text);
      }
    }

    .cat-chip--active {
      background: var(--orb-text);
      border-color: var(--orb-text);
      color: var(--orb-bg);

      &:hover {
        background: var(--orb-text);
        color: var(--orb-bg);
      }
    }

    .catalog-count {
      font-size: 0.78125rem;
      color: var(--orb-text-muted);
    }

    .app-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
      gap: 20px;
    }

    .app-grid--compact {
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 14px;
    }

    .empty-results {
      padding: 48px 24px;
      text-align: center;
      border-radius: var(--orb-radius-lg);
      border: 1px dashed var(--orb-border-strong);
      background: var(--orb-surface);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;

      h3 {
        margin: 0;
        font-size: 1rem;
        color: var(--orb-text);
      }

      p {
        margin: 0;
        font-size: 0.875rem;
        color: var(--orb-text-secondary);
        max-width: 420px;
      }
    }

    @media (max-width: 900px) {
      .header__inner {
        flex-wrap: wrap;
        padding: 12px 16px;
        gap: 12px;
      }

      .search-wrap {
        order: 3;
        flex-basis: 100%;
        max-width: none;
      }

      .header__actions {
        margin-left: auto;
      }

      .brand__tagline {
        display: none;
      }

      .header__install-btn span {
        display: none;
      }
    }

    @media (max-width: 600px) {
      .catalog-main {
        padding: 16px 14px calc(32px + env(safe-area-inset-bottom, 0px));
      }

      .app-grid,
      .app-grid--compact {
        grid-template-columns: 1fr;
        gap: 14px;
      }

      .search-wrap__kbd-btn {
        display: none;
      }

      .search-wrap__input {
        padding-right: 36px;
      }
    }
  `,
})
export class CatalogViewComponent {
  protected readonly registry = inject(AppRegistryService);
  protected readonly workspace = inject(WorkspaceService);
  protected readonly preferences = inject(PreferencesService);
  protected readonly pwa = inject(PwaService);
  private readonly searchService = inject(SearchService);

  readonly inspectApp = output<OrbitApp>();
  readonly openSettings = output<void>();
  readonly openCommandPalette = output<void>();
  readonly requestCloseTab = output<string>();

  protected readonly query = signal('');
  protected readonly selectedCategory = signal<AppCategory | 'all'>('all');

  protected readonly visibleCategories = computed(() => {
    const present = this.registry.categoriesPresent();
    return APP_CATEGORIES.filter((cat) => present.has(cat.id));
  });

  protected readonly favoriteApps = computed(() => {
    const byId = this.registry.appsById();
    return this.preferences
      .favorites()
      .map((id) => byId.get(id))
      .filter((app): app is OrbitApp => Boolean(app));
  });

  protected readonly recentApps = computed(() => {
    const byId = this.registry.appsById();
    const favs = this.preferences.favoriteSet();
    return this.preferences
      .recents()
      .map((entry) => byId.get(entry.appId))
      .filter((app): app is OrbitApp => app !== undefined)
      .filter((app) => !favs.has(app.id))
      .slice(0, 5);
  });

  protected readonly filteredResults = computed(() => {
    const allApps = this.registry.apps();
    const category = this.selectedCategory();
    const scoped =
      category === 'all' ? allApps : allApps.filter((app) => app.category === category);
    return this.searchService.search(scoped, this.query());
  });

  protected readonly themeIcon = computed(() => {
    const pref = this.preferences.theme();
    if (pref === 'dark') return 'orbit-moon';
    if (pref === 'light') return 'orbit-sun';
    return 'orbit-monitor';
  });

  protected readonly themeLabel = computed(() => {
    const pref = this.preferences.theme();
    if (pref === 'dark') return 'Tema oscuro (clic para cambiar)';
    if (pref === 'light') return 'Tema claro (clic para cambiar)';
    return 'Tema del sistema (clic para cambiar)';
  });

  protected onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.query.set(value);
  }

  protected resetFilters(): void {
    this.query.set('');
    this.selectedCategory.set('all');
  }

  protected joinAppNames(apps: readonly OrbitApp[]): string {
    return apps.map((a) => a.name).join(', ');
  }
}
