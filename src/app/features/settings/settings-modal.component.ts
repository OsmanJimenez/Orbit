import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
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
import { CardDensity, OrbitTheme } from '../../core/persistence/local-storage.service';
import { PwaDiagnosticReport, PwaService } from '../../core/pwa/pwa.service';
import { WorkspaceService } from '../workspace/workspace.service';

@Component({
  selector: 'orb-settings-modal',
  standalone: true,
  imports: [AtralumeButton, AtralumeIconButton, AtralumeIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="modal-backdrop" (click)="close.emit()" role="presentation">
        <section
          class="modal"
          role="dialog"
          aria-modal="true"
          aria-label="Configuración de Orbit"
          (click)="$event.stopPropagation()"
        >
          <header class="modal__head">
            <div>
              <h2>Configuración</h2>
              <p class="modal__sub">Preferencias locales y diagnóstico PWA</p>
            </div>
            <button atrIconButton type="button" aria-label="Cerrar configuración" (click)="close.emit()">
              <atr-icon name="orbit-close" />
            </button>
          </header>

          <div class="modal__body">
            <!-- Theme -->
            <div class="setting-block">
              <div class="setting-block__label">
                <strong>Tema de interfaz</strong>
                <span>Cambiar el tema no recarga las aplicaciones abiertas.</span>
              </div>
              <div class="segmented" role="radiogroup" aria-label="Tema de interfaz">
                @for (opt of themeOptions; track opt.value) {
                  <button
                    type="button"
                    role="radio"
                    class="segmented__btn"
                    [class.segmented__btn--active]="preferences.theme() === opt.value"
                    [attr.aria-checked]="preferences.theme() === opt.value"
                    (click)="preferences.setTheme(opt.value)"
                  >
                    {{ opt.label }}
                  </button>
                }
              </div>
            </div>

            <!-- Density -->
            <div class="setting-block">
              <div class="setting-block__label">
                <strong>Densidad del catálogo</strong>
                <span>Ajusta el tamaño de las tarjetas en la pantalla de inicio.</span>
              </div>
              <div class="segmented" role="radiogroup" aria-label="Densidad del catálogo">
                @for (opt of densityOptions; track opt.value) {
                  <button
                    type="button"
                    role="radio"
                    class="segmented__btn"
                    [class.segmented__btn--active]="preferences.cardDensity() === opt.value"
                    [attr.aria-checked]="preferences.cardDensity() === opt.value"
                    (click)="preferences.setCardDensity(opt.value)"
                  >
                    {{ opt.label }}
                  </button>
                }
              </div>
            </div>

            <!-- PWA Install -->
            <div class="setting-block setting-block--col">
              <div class="setting-block__label">
                <strong>Aplicación instalable (PWA)</strong>
                @if (pwa.isInstalled()) {
                  <span>Orbit se está ejecutando como aplicación instalada.</span>
                } @else if (pwa.canPromptInstall()) {
                  <span>Tu navegador permite instalar Orbit directamente ahora.</span>
                } @else {
                  <span>{{ manualGuidance().title }}</span>
                }
              </div>

              @if (pwa.canPromptInstall()) {
                <div>
                  <button atrButton appearance="filled" size="small" type="button" (click)="pwa.promptInstall()">
                    <atr-icon name="orbit-download" />
                    Instalar Orbit
                  </button>
                </div>
              } @else if (!pwa.isInstalled()) {
                <ol class="install-steps">
                  @for (step of manualGuidance().steps; track step) {
                    <li>{{ step }}</li>
                  }
                </ol>
              }
            </div>

            <!-- Updates -->
            @if (pwa.updateAvailable()) {
              <div class="setting-block setting-block--col setting-block--notice">
                <div class="setting-block__label">
                  <strong>Actualización de Orbit disponible</strong>
                  <span>
                    @if (workspace.hasOpenTabs()) {
                      Tienes {{ workspace.openCount() }} pestañas abiertas. Aplicar la actualización recargará el contenedor.
                    } @else {
                      Hay una nueva versión lista para activarse.
                    }
                  </span>
                </div>
                <div>
                  <button atrButton appearance="filled" size="small" type="button" (click)="pwa.applyUpdate()">
                    Aplicar actualización
                  </button>
                </div>
              </div>
            }

            <!-- Discrete PWA Diagnostics -->
            <details class="diag" (toggle)="onDiagToggle($event)">
              <summary class="diag__summary">
                <span>Diagnóstico PWA y compilación</span>
                <span class="orb-mono diag__version">
                  v{{ pwa.buildInfo.version }} · {{ pwa.buildInfo.commit }}
                </span>
              </summary>

              @if (report(); as r) {
                <div class="diag__content">
                  <dl class="diag__grid">
                    <div><dt>URL actual</dt><dd class="orb-mono">{{ r.currentUrl }}</dd></div>
                    <div><dt>Base URI</dt><dd class="orb-mono">{{ r.baseUri }}</dd></div>
                    <div><dt>Manifest</dt><dd>{{ r.manifest.reachable ? 'Accesible (HTTP ' + r.manifest.status + ')' : (r.manifest.fetchError || 'No verificado') }}</dd></div>
                    <div><dt>ID / Start / Scope</dt><dd class="orb-mono">{{ r.manifest.id || '—' }} · {{ r.manifest.startUrl || '—' }} · {{ r.manifest.scope || '—' }}</dd></div>
                    <div><dt>Iconos</dt><dd>{{ r.manifest.iconCount }} declarados ({{ r.manifest.hasMaskableIcon ? 'incluye maskable' : 'sin maskable' }})</dd></div>
                    <div><dt>Service Worker</dt><dd>{{ r.serviceWorker.controllerActive ? 'Controlador activo' : 'Sin controlador activo' }} ({{ r.serviceWorker.registrationCount }} reg.)</dd></div>
                    <div><dt>Modo standalone</dt><dd>{{ r.standalone ? 'Sí' : 'No' }}</dd></div>
                    <div><dt>beforeinstallprompt</dt><dd>{{ r.installPrompt.eventCaptured ? 'Capturado (' + r.installPrompt.capturedAtMs + ' ms)' : 'No emitido por el navegador' }}</dd></div>
                    <div><dt>Compilación</dt><dd class="orb-mono">{{ r.build.version }} ({{ r.build.commit }}) · {{ r.build.builtAt }}</dd></div>
                  </dl>

                  @if (r.observedFacts.length > 0) {
                    <ul class="diag__facts">
                      @for (fact of r.observedFacts; track fact) {
                        <li>{{ fact }}</li>
                      }
                    </ul>
                  }

                  <div class="diag__actions">
                    <button atrButton appearance="outlined" size="small" type="button" (click)="refreshReport()">
                      Actualizar diagnóstico
                    </button>
                    <button atrButton appearance="outlined" size="small" type="button" (click)="exportJson()">
                      <atr-icon name="orbit-download" />
                      Exportar JSON
                    </button>
                  </div>
                </div>
              }
            </details>
          </div>
        </section>
      </div>
    }
  `,
  styles: `
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(8, 12, 20, 0.56);
      backdrop-filter: blur(4px);
      z-index: 65;
      display: grid;
      place-items: center;
      padding: 16px;
    }

    .modal {
      width: 100%;
      max-width: 560px;
      max-height: 88dvh;
      border-radius: var(--orb-radius-lg);
      background: var(--orb-surface);
      border: 1px solid var(--orb-border-strong);
      box-shadow: var(--orb-shadow-lg);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .modal__head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      padding: 18px 20px 14px;
      border-bottom: 1px solid var(--orb-border);

      h2 {
        margin: 0;
        font-size: 1.0625rem;
        font-weight: 600;
      }
    }

    .modal__sub {
      margin: 2px 0 0;
      font-size: 0.8125rem;
      color: var(--orb-text-muted);
    }

    .modal__body {
      padding: 18px 20px 22px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .setting-block {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
    }

    .setting-block--col {
      flex-direction: column;
      align-items: stretch;
    }

    .setting-block--notice {
      padding: 12px 14px;
      border-radius: var(--orb-radius-md);
      background: var(--orb-accent-soft);
      border: 1px solid color-mix(in srgb, var(--orb-accent) 28%, transparent);
    }

    .setting-block__label {
      display: flex;
      flex-direction: column;
      gap: 2px;

      strong {
        font-size: 0.875rem;
        font-weight: 600;
        color: var(--orb-text);
      }

      span {
        font-size: 0.8125rem;
        color: var(--orb-text-secondary);
      }
    }

    .segmented {
      display: inline-flex;
      padding: 3px;
      border-radius: var(--orb-radius-sm);
      background: var(--orb-surface-subtle);
      border: 1px solid var(--orb-border);
    }

    .segmented__btn {
      padding: 5px 11px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--orb-text-secondary);
      font-family: inherit;
      font-size: 0.8125rem;
      font-weight: 500;
      cursor: pointer;
    }

    .segmented__btn--active {
      background: var(--orb-surface);
      color: var(--orb-text);
      box-shadow: var(--orb-shadow-sm);
    }

    .install-steps {
      margin: 4px 0 0;
      padding-left: 18px;
      font-size: 0.8125rem;
      color: var(--orb-text-secondary);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .diag {
      border: 1px solid var(--orb-border);
      border-radius: var(--orb-radius-md);
      background: var(--orb-bg);
    }

    .diag__summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 11px 14px;
      cursor: pointer;
      font-size: 0.84375rem;
      font-weight: 500;
      color: var(--orb-text-secondary);
      list-style: none;
    }

    .diag__version {
      font-size: 0.75rem;
      color: var(--orb-text-muted);
    }

    .diag__content {
      padding: 0 14px 14px;
      border-top: 1px solid var(--orb-border);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .diag__grid {
      margin: 12px 0 0;
      display: grid;
      gap: 8px;

      > div {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      dt {
        font-size: 0.72rem;
        font-weight: 600;
        color: var(--orb-text-muted);
      }

      dd {
        margin: 0;
        font-size: 0.8125rem;
        color: var(--orb-text);
        word-break: break-all;
      }
    }

    .diag__facts {
      margin: 0;
      padding-left: 18px;
      font-size: 0.78125rem;
      color: var(--orb-text-secondary);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .diag__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
  `,
})
export class SettingsModalComponent {
  protected readonly preferences = inject(PreferencesService);
  protected readonly pwa = inject(PwaService);
  protected readonly workspace = inject(WorkspaceService);

  readonly open = input<boolean>(false);
  readonly close = output<void>();

  protected readonly report = signal<PwaDiagnosticReport | null>(null);

  protected readonly themeOptions: ReadonlyArray<{ value: OrbitTheme; label: string }> = [
    { value: 'system', label: 'Sistema' },
    { value: 'light', label: 'Claro' },
    { value: 'dark', label: 'Oscuro' },
  ];

  protected readonly densityOptions: ReadonlyArray<{ value: CardDensity; label: string }> = [
    { value: 'comfortable', label: 'Cómoda' },
    { value: 'compact', label: 'Compacta' },
  ];

  protected readonly manualGuidance = () => this.pwa.getManualInstallGuidance();

  constructor() {
    effect(() => {
      if (this.open() && !this.report()) {
        void this.refreshReport();
      }
    });
  }

  protected onDiagToggle(event: Event): void {
    const details = event.target as HTMLDetailsElement;
    if (details.open) {
      void this.refreshReport();
    }
  }

  protected async refreshReport(): Promise<void> {
    const diag = await this.pwa.getDiagnosticReport();
    this.report.set(diag);
  }

  protected exportJson(): void {
    const r = this.report();
    if (!r) return;
    const blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orbit-pwa-diagnostic-${r.build.commit}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) {
      this.close.emit();
    }
  }
}
