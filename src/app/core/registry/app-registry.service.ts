import { Injectable, computed, signal } from '@angular/core';
import { isLocalRuntime } from '../security/url-validator';
import {
  OrbitApp,
  ProductTool,
  RegistryValidationError,
} from './app-registry.models';
import { validateProductManifest, validateRegistryIndex } from './app-registry.validator';

export type RegistryLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

@Injectable({ providedIn: 'root' })
export class AppRegistryService {
  private readonly _status = signal<RegistryLoadStatus>('idle');
  private readonly _apps = signal<readonly OrbitApp[]>([]);
  private readonly _errors = signal<readonly RegistryValidationError[]>([]);
  private readonly _loadError = signal<string | null>(null);

  readonly status = this._status.asReadonly();
  readonly apps = this._apps.asReadonly();
  readonly validationErrors = this._errors.asReadonly();
  readonly loadError = this._loadError.asReadonly();

  readonly appsById = computed(() => {
    const map = new Map<string, OrbitApp>();
    for (const app of this._apps()) {
      map.set(app.id, app);
    }
    return map;
  });

  readonly allTools = computed<readonly ProductTool[]>(() => {
    const list: ProductTool[] = [];
    for (const app of this._apps()) {
      list.push(...app.tools);
    }
    return list;
  });

  readonly toolsByKey = computed(() => {
    const map = new Map<string, ProductTool>();
    for (const tool of this.allTools()) {
      map.set(tool.key, tool);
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

    const indexUrl = this.resolveIndexUrl();
    const baseDir = indexUrl.slice(0, indexUrl.lastIndexOf('/') + 1);

    try {
      const indexRes = await fetch(indexUrl, { cache: 'no-cache' });
      if (!indexRes.ok) {
        throw new Error(
          `No se pudo cargar el índice del catálogo (${indexRes.status} ${indexRes.statusText}).`,
        );
      }

      const rawIndex: unknown = await indexRes.json();
      const indexResult = validateRegistryIndex(rawIndex);
      if (!indexResult.index) {
        this._errors.set(indexResult.errors);
        this._status.set('error');
        this._loadError.set(
          indexResult.errors[0]?.message ?? 'El índice del catálogo es inválido.',
        );
        return;
      }

      const allErrors: RegistryValidationError[] = [...indexResult.errors];
      const settled = await Promise.allSettled(
        indexResult.index.products.map(async (relPath) => {
          const res = await fetch(`${baseDir}${relPath}`, { cache: 'no-cache' });
          if (!res.ok) {
            throw new Error(`HTTP ${res.status} al cargar ${relPath}`);
          }
          const json: unknown = await res.json();
          return { relPath, json };
        }),
      );

      const validProducts: OrbitApp[] = [];
      const seenProductIds = new Set<string>();

      for (const outcome of settled) {
        if (outcome.status === 'rejected') {
          allErrors.push({
            field: 'manifest',
            message: outcome.reason instanceof Error ? outcome.reason.message : 'Error de carga.',
          });
          continue;
        }
        const { relPath, json } = outcome.value;
        const validated = validateProductManifest(json, { source: relPath });
        allErrors.push(...validated.errors);

        if (validated.product) {
          if (seenProductIds.has(validated.product.id)) {
            allErrors.push({
              source: relPath,
              appId: validated.product.id,
              field: 'id',
              message: `Producto duplicado: "${validated.product.id}".`,
            });
            continue;
          }
          seenProductIds.add(validated.product.id);
          validProducts.push(validated.product);
        }
      }

      this._errors.set(allErrors);
      this._apps.set(validProducts);

      if (validProducts.length === 0) {
        this._status.set('error');
        this._loadError.set(allErrors[0]?.message ?? 'No se cargó ningún producto válido.');
        return;
      }

      this._status.set('ready');
    } catch (err) {
      this._status.set('error');
      this._loadError.set(
        err instanceof Error ? err.message : 'Error inesperado al cargar el catálogo modular.',
      );
    }
  }

  getById(id: string): OrbitApp | undefined {
    return this.appsById().get(id);
  }

  getToolByKey(key: string): ProductTool | undefined {
    return this.toolsByKey().get(key);
  }

  private resolveIndexUrl(): string {
    // Allow local E2E test harness to point to controlled fixtures on localhost only
    if (isLocalRuntime() && typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('registry');
      if (param && /^[a-zA-Z0-9/_\-.]+\.json$/.test(param) && !param.includes('..')) {
        return param;
      }
    }
    return 'registry/index.json';
  }
}
