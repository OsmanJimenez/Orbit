import { Injectable, computed, signal } from '@angular/core';
import { isLocalRuntime } from '../security/url-validator';
import { OrbitApp, RegistryValidationError } from './app-registry.models';
import { validateRegistryDocument } from './app-registry.validator';

export type RegistryLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

@Injectable({ providedIn: 'root' })
export class AppRegistryService {
  private readonly _status = signal<RegistryLoadStatus>('idle');
  private readonly _apps = signal<readonly OrbitApp[]>([]);
  private readonly _errors = signal<readonly RegistryValidationError[]>([]);
  private readonly _loadError = signal<string | null>(null);
  private readonly _schemaVersion = signal<number>(1);

  readonly status = this._status.asReadonly();
  readonly apps = this._apps.asReadonly();
  readonly validationErrors = this._errors.asReadonly();
  readonly loadError = this._loadError.asReadonly();
  readonly schemaVersion = this._schemaVersion.asReadonly();

  readonly appsById = computed(() => {
    const map = new Map<string, OrbitApp>();
    for (const app of this._apps()) {
      map.set(app.id, app);
    }
    return map;
  });

  readonly categoriesPresent = computed(() => {
    const set = new Set<string>();
    for (const app of this._apps()) {
      set.add(app.category);
    }
    return set;
  });

  async load(): Promise<void> {
    this._status.set('loading');
    this._loadError.set(null);
    this._errors.set([]);

    const registryUrl = this.resolveRegistryUrl();

    try {
      const response = await fetch(registryUrl, { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error(`No se pudo cargar el registro (${response.status} ${response.statusText}).`);
      }

      const raw: unknown = await response.json();
      const result = validateRegistryDocument(raw);

      this._schemaVersion.set(result.schemaVersion);
      this._errors.set(result.errors);
      this._apps.set(result.applications);

      if (result.applications.length === 0) {
        this._status.set('error');
        this._loadError.set(
          result.errors[0]?.message ?? 'El registro no contiene aplicaciones válidas.',
        );
        return;
      }

      this._status.set('ready');
    } catch (err) {
      this._status.set('error');
      this._loadError.set(
        err instanceof Error ? err.message : 'Error inesperado al leer el registro de aplicaciones.',
      );
    }
  }

  getById(id: string): OrbitApp | undefined {
    return this.appsById().get(id);
  }

  private resolveRegistryUrl(): string {
    // Allow local E2E test harness to point to a controlled test registry on localhost only
    if (isLocalRuntime() && typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('registry');
      if (param && /^[a-zA-Z0-9/_\-.]+\.json$/.test(param) && !param.includes('..')) {
        return param;
      }
    }
    return 'registry/apps.json';
  }
}
