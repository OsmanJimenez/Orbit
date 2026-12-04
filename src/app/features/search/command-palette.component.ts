import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { AtralumeIcon } from '@osmanjimenez/atralume/icon';
import { PreferencesService } from '../../core/configuration/preferences.service';
import { AppRegistryService } from '../../core/registry/app-registry.service';
import { WorkspaceService } from '../workspace/workspace.service';
import { HighlightSegment, SearchService } from './search.service';

interface PaletteItem {
  readonly id: string;
  readonly titleSegments: readonly HighlightSegment[];
  readonly subtitle: string;
  readonly icon?: string;
  readonly iconName?: string;
  readonly badge?: string;
  readonly execute: () => void;
}

@Component({
  selector: 'orb-command-palette',
  standalone: true,
  imports: [AtralumeIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="cp-backdrop" (click)="close.emit()" role="presentation">
        <div
          class="cp-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Paleta de comandos de Orbit"
          (click)="$event.stopPropagation()"
        >
          <div class="cp-input-row">
            <atr-icon name="orbit-search" class="cp-input-icon" />
            <input
              #inputEl
              type="search"
              class="cp-input"
              placeholder="Buscar producto, herramienta o comando…"
              aria-label="Buscar en la paleta de comandos"
              [value]="query()"
              (input)="onInput($event)"
              (keydown)="onKeydown($event)"
            />
            <span class="orb-kbd">Esc</span>
          </div>

          <div class="cp-list" role="listbox">
            @for (item of items(); track item.id; let idx = $index) {
              <button
                type="button"
                role="option"
                class="cp-item"
                [class.cp-item--active]="idx === selectedIndex()"
                [attr.aria-selected]="idx === selectedIndex()"
                (mouseenter)="selectedIndex.set(idx)"
                (click)="runItem(item)"
              >
                @if (item.icon) {
                  <img [src]="item.icon" [alt]="''" width="22" height="22" class="cp-item__img" />
                } @else if (item.iconName) {
                  <atr-icon [name]="item.iconName" class="cp-item__svg" />
                }
                <div class="cp-item__text">
                  <span class="cp-item__title">
                    @for (seg of item.titleSegments; track $index) {
                      @if (seg.matched) {
                        <mark class="cp-mark">{{ seg.text }}</mark>
                      } @else {
                        {{ seg.text }}
                      }
                    }
                  </span>
                  <span class="cp-item__sub">{{ item.subtitle }}</span>
                </div>
                @if (item.badge) {
                  <span class="cp-item__badge">{{ item.badge }}</span>
                }
              </button>
            } @empty {
              <div class="cp-empty">Sin coincidencias para «{{ query() }}».</div>
            }
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .cp-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(8, 12, 20, 0.54);
      backdrop-filter: blur(4px);
      z-index: 70;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 12vh 16px 24px;
    }

    .cp-dialog {
      width: 100%;
      max-width: 600px;
      border-radius: var(--orb-radius-lg);
      background: var(--orb-surface);
      border: 1px solid var(--orb-border-strong);
      box-shadow: var(--orb-shadow-lg);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .cp-input-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      border-bottom: 1px solid var(--orb-border);
    }

    .cp-input-icon {
      color: var(--orb-text-muted);
    }

    .cp-input {
      flex: 1;
      border: 0;
      background: transparent;
      color: var(--orb-text);
      font-family: inherit;
      font-size: 0.9375rem;
      outline: none;

      &::placeholder {
        color: var(--orb-text-muted);
      }
    }

    .cp-list {
      max-height: min(58vh, 440px);
      overflow-y: auto;
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .cp-item {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 9px 10px;
      border: 0;
      border-radius: var(--orb-radius-sm);
      background: transparent;
      color: var(--orb-text);
      font-family: inherit;
      text-align: left;
      cursor: pointer;
    }

    .cp-item--active {
      background: var(--orb-surface-subtle);
    }

    .cp-item__img {
      border-radius: 6px;
      flex-shrink: 0;
    }

    .cp-item__svg {
      color: var(--orb-text-secondary);
      flex-shrink: 0;
    }

    .cp-item__text {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .cp-item__title {
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--orb-text);
    }

    .cp-mark {
      background: var(--orb-accent-soft);
      color: var(--orb-text);
      padding: 0 2px;
      border-radius: 3px;
    }

    .cp-item__sub {
      font-size: 0.78125rem;
      color: var(--orb-text-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .cp-item__badge {
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--orb-accent-soft);
      color: var(--orb-accent);
      font-size: 0.72rem;
      font-weight: 500;
      flex-shrink: 0;
    }

    .cp-empty {
      padding: 28px 16px;
      text-align: center;
      font-size: 0.875rem;
      color: var(--orb-text-muted);
    }
  `,
})
export class CommandPaletteComponent {
  private readonly registry = inject(AppRegistryService);
  private readonly workspace = inject(WorkspaceService);
  private readonly preferences = inject(PreferencesService);
  private readonly search = inject(SearchService);

  readonly open = input<boolean>(false);
  readonly close = output<void>();
  readonly openSettings = output<void>();

  private readonly inputEl = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  protected readonly query = signal('');
  protected readonly selectedIndex = signal(0);

  protected readonly items = computed<readonly PaletteItem[]>(() => {
    const q = this.query().trim();
    const list: PaletteItem[] = [];
    const openKeys = this.workspace.openSessionKeys();

    if (!q) {
      for (const tab of this.workspace.tabs()) {
        list.push({
          id: `open:${tab.sessionKey}`,
          titleSegments: [{ text: tab.title, matched: false }],
          subtitle: tab.tool ? `${tab.app.name} · Sesión abierta` : 'Cambiar a sesión abierta',
          icon: tab.app.icon,
          badge: 'Abierta',
          execute: () => this.workspace.activateTab(tab.sessionKey),
        });
      }
    }

    const hits = this.search.searchAll(this.registry.apps(), q).slice(0, 14);
    for (const hit of hits) {
      if (hit.kind === 'tool') {
        list.push({
          id: hit.id,
          titleSegments: hit.titleSegments,
          subtitle: `${hit.app.name} · ${hit.tool.description}`,
          icon: hit.app.icon,
          badge: openKeys.has(hit.tool.key)
            ? 'Abierta'
            : hit.tool.executable
              ? 'Herramienta'
              : hit.app.name,
          execute: () => this.workspace.openTool(hit.app, hit.tool),
        });
      } else {
        const key = `product:${hit.app.id}`;
        if (!q && openKeys.has(key)) continue;
        list.push({
          id: hit.id,
          titleSegments: hit.titleSegments,
          subtitle: hit.app.tagline,
          icon: hit.app.icon,
          badge: openKeys.has(key)
            ? 'Abierta'
            : this.preferences.isFavorite(hit.app.id)
              ? 'Favorito'
              : 'Producto',
          execute: () => this.workspace.openApp(hit.app),
        });
      }
    }

    const commands: PaletteItem[] = [
      {
        id: 'cmd:home',
        titleSegments: [{ text: 'Ir al inicio de Orbit', matched: false }],
        subtitle: 'Mostrar catálogo sin cerrar sesiones abiertas',
        iconName: 'orbit-home',
        execute: () => this.workspace.goHome(),
      },
      {
        id: 'cmd:theme',
        titleSegments: [{ text: 'Cambiar tema visual', matched: false }],
        subtitle: `Tema actual: ${this.preferences.theme()}`,
        iconName: 'orbit-moon',
        execute: () => this.preferences.cycleTheme(),
      },
      {
        id: 'cmd:settings',
        titleSegments: [{ text: 'Configuración y diagnóstico PWA', matched: false }],
        subtitle: 'Preferencias locales, instalación y estado del contenedor',
        iconName: 'orbit-settings',
        execute: () => this.openSettings.emit(),
      },
    ];

    if (this.workspace.viewMode() === 'workspace') {
      commands.unshift({
        id: 'cmd:immersive',
        titleSegments: [
          {
            text: this.workspace.immersive() ? 'Salir del modo inmersivo' : 'Activar modo inmersivo',
            matched: false,
          },
        ],
        subtitle: 'Mostrar u ocultar la barra de Orbit',
        iconName: 'orbit-maximize',
        execute: () => this.workspace.toggleImmersive(),
      });
    }

    if (!q) {
      list.push(...commands);
    } else {
      const qLower = q.toLowerCase();
      for (const cmd of commands) {
        const title = cmd.titleSegments.map((s) => s.text).join('');
        if (title.toLowerCase().includes(qLower) || cmd.subtitle.toLowerCase().includes(qLower)) {
          list.push(cmd);
        }
      }
    }

    return list;
  });

  constructor() {
    effect(() => {
      if (this.open()) {
        this.query.set('');
        this.selectedIndex.set(0);
        setTimeout(() => this.inputEl()?.nativeElement.focus(), 0);
      }
    });
  }

  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.selectedIndex.set(0);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.items().length;
    if (event.key === 'ArrowDown' && count > 0) {
      event.preventDefault();
      this.selectedIndex.update((i) => (i + 1) % count);
    } else if (event.key === 'ArrowUp' && count > 0) {
      event.preventDefault();
      this.selectedIndex.update((i) => (i - 1 + count) % count);
    } else if (event.key === 'Enter' && count > 0) {
      event.preventDefault();
      const current = this.items()[this.selectedIndex()];
      if (current) this.runItem(current);
    }
  }

  protected runItem(item: PaletteItem): void {
    this.close.emit();
    item.execute();
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) {
      this.close.emit();
    }
  }
}
