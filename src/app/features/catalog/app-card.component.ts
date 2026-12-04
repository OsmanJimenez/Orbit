import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AtralumeIconButton } from '@osmanjimenez/atralume/icon-button';
import { AtralumeIcon } from '@osmanjimenez/atralume/icon';
import { CardDensity } from '../../core/persistence/local-storage.service';
import { OrbitApp, ProductTool } from '../../core/registry/app-registry.models';

@Component({
  selector: 'orb-app-card',
  standalone: true,
  imports: [AtralumeIconButton, AtralumeIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article
      class="card"
      [class.card--open]="isOpen()"
      [class.card--compact]="density() === 'compact'"
      [style.--card-accent]="app().accentColor"
    >
      <button
        type="button"
        class="card__cover-btn"
        (click)="open.emit(app())"
        [attr.aria-label]="'Abrir ' + app().name"
      >
        <div class="card__cover">
          @if (app().cover) {
            <img
              [src]="app().cover"
              [alt]="'Portada de ' + app().name"
              class="card__cover-img"
              [attr.loading]="priority() ? 'eager' : 'lazy'"
              [attr.fetchpriority]="priority() ? 'high' : null"
              decoding="async"
            />
          } @else {
            <div class="card__cover-fallback">
              <img [src]="app().icon" [alt]="app().name" width="44" height="44" />
            </div>
          }

          @if (isOpen()) {
            <span class="card__session-pill" aria-label="Sesión abierta">
              <span class="card__session-dot" aria-hidden="true"></span>
              Abierta
            </span>
          }

          @if (app().launch.type === 'external') {
            <span class="card__external-pill">Externa</span>
          }
        </div>
      </button>

      <div class="card__body">
        <div class="card__head">
          <button type="button" class="card__title-btn" (click)="open.emit(app())">
            <img
              [src]="app().icon"
              [alt]="''"
              class="card__icon"
              width="32"
              height="32"
              [attr.loading]="priority() ? 'eager' : 'lazy'"
            />
            <div class="card__titles">
              <div class="card__name-row">
                <h3 class="card__name">{{ app().name }}</h3>
                @if (app().tools.length > 0) {
                  <span class="card__tool-count orb-mono">{{ app().tools.length }}</span>
                }
              </div>
              <p class="card__tagline">{{ app().tagline }}</p>
            </div>
          </button>

          <div class="card__actions">
            <button
              atrIconButton
              type="button"
              [class.card__fav--active]="isFavorite()"
              [attr.aria-label]="
                isFavorite()
                  ? 'Quitar ' + app().name + ' de favoritos'
                  : 'Añadir ' + app().name + ' a favoritos'
              "
              [attr.aria-pressed]="isFavorite()"
              (click)="toggleFavorite.emit(app().id)"
            >
              <atr-icon [name]="isFavorite() ? 'orbit-star-filled' : 'orbit-star'" />
            </button>

            <button
              atrIconButton
              type="button"
              [attr.aria-label]="'Ficha y herramientas de ' + app().name"
              title="Ver herramientas y detalles"
              (click)="inspect.emit(app())"
            >
              <atr-icon name="orbit-info" />
            </button>
          </div>
        </div>

        @if (matchedTool(); as tool) {
          <button type="button" class="card__match" (click)="openTool.emit({ app: app(), tool })">
            <span class="card__match-dot" aria-hidden="true"></span>
            <span class="card__match-text">{{ tool.name }}</span>
          </button>
        }
      </div>
    </article>
  `,
  styles: `
    .card {
      position: relative;
      display: flex;
      flex-direction: column;
      background: var(--orb-surface);
      border: 1px solid var(--orb-border);
      border-radius: var(--orb-radius-lg);
      overflow: hidden;
      transition: border-color var(--orb-duration-fast) var(--orb-ease),
        box-shadow var(--orb-duration-fast) var(--orb-ease);

      &:hover {
        border-color: var(--orb-border-strong);
        box-shadow: var(--orb-shadow-md);
      }
    }

    .card--open {
      border-color: color-mix(in srgb, var(--card-accent, var(--orb-accent)) 48%, var(--orb-border));
    }

    .card__cover-btn {
      display: block;
      width: 100%;
      padding: 0;
      border: 0;
      background: none;
      cursor: pointer;
      text-align: left;
    }

    .card__cover {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      background: var(--orb-surface-subtle);
      overflow: hidden;
      border-bottom: 1px solid var(--orb-border);
    }

    .card--compact .card__cover {
      aspect-ratio: 21 / 10;
    }

    .card__cover-img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 260ms var(--orb-ease);
    }

    .card:hover .card__cover-img {
      transform: scale(1.018);
    }

    .card__cover-fallback {
      width: 100%;
      height: 100%;
      display: grid;
      place-items: center;
    }

    .card__session-pill,
    .card__external-pill {
      position: absolute;
      top: 10px;
      right: 10px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 24px;
      padding: 0 10px;
      border-radius: 999px;
      background: rgba(11, 15, 23, 0.8);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #f8fafc;
      font-size: 11px;
      font-weight: 500;
    }

    .card__session-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--card-accent, var(--orb-success));
    }

    .card__body {
      padding: 14px 16px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .card--compact .card__body {
      padding: 12px 14px;
    }

    .card__head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }

    .card__title-btn {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      flex: 1;
      min-width: 0;
      padding: 0;
      border: 0;
      background: none;
      cursor: pointer;
      text-align: left;
      color: inherit;
    }

    .card__icon {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      flex-shrink: 0;
      margin-top: 1px;
    }

    .card__titles {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .card__name-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .card__name {
      margin: 0;
      font-size: 0.96875rem;
      font-weight: 600;
      color: var(--orb-text);
      line-height: 1.3;
    }

    .card__tool-count {
      font-size: 0.6875rem;
      padding: 1px 6px;
      border-radius: 999px;
      background: var(--orb-surface-subtle);
      color: var(--orb-text-muted);
      border: 1px solid var(--orb-border);
    }

    .card__tagline {
      margin: 0;
      font-size: 0.8125rem;
      color: var(--orb-text-secondary);
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .card__actions {
      display: flex;
      align-items: center;
      gap: 2px;
      flex-shrink: 0;
    }

    .card__fav--active {
      color: #f59e0b !important;
    }

    .card__match {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      align-self: flex-start;
      padding: 5px 10px;
      border-radius: var(--orb-radius-sm);
      border: 1px solid color-mix(in srgb, var(--card-accent, var(--orb-accent)) 32%, transparent);
      background: color-mix(in srgb, var(--card-accent, var(--orb-accent)) 10%, transparent);
      color: var(--orb-text);
      font-size: 0.78125rem;
      font-weight: 500;
      cursor: pointer;
    }

    .card__match-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--card-accent, var(--orb-accent));
      flex-shrink: 0;
    }
  `,
})
export class AppCardComponent {
  readonly app = input.required<OrbitApp>();
  readonly isOpen = input<boolean>(false);
  readonly isFavorite = input<boolean>(false);
  readonly density = input<CardDensity>('comfortable');
  readonly priority = input<boolean>(false);
  readonly matchedTool = input<ProductTool | undefined>(undefined);

  readonly open = output<OrbitApp>();
  readonly openTool = output<{ readonly app: OrbitApp; readonly tool: ProductTool }>();
  readonly toggleFavorite = output<string>();
  readonly inspect = output<OrbitApp>();
}
