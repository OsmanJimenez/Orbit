import { describe, expect, it } from 'vitest';
import registryIndex from '../../../../public/registry/index.json';
import aivoraManifest from '../../../../public/registry/products/aivora.json';
import atralumeManifest from '../../../../public/registry/products/atralume.json';
import fluxenManifest from '../../../../public/registry/products/fluxen.json';
import fusatourManifest from '../../../../public/registry/products/fusatour.json';
import markoraManifest from '../../../../public/registry/products/markora.json';
import ritvenaManifest from '../../../../public/registry/products/ritvena.json';
import trazenaManifest from '../../../../public/registry/products/trazena.json';
import {
  resolveToolUrl,
  validateProductManifest,
  validateRegistryIndex,
} from './app-registry.validator';

describe('modular app-registry.validator', () => {
  it('validates registry/index.json and all 7 production product manifests with zero errors', () => {
    const idx = validateRegistryIndex(registryIndex);
    expect(idx.valid).toBe(true);
    expect(idx.errors).toEqual([]);
    expect(idx.index?.products.length).toBe(7);

    const manifests = [
      fluxenManifest,
      ritvenaManifest,
      trazenaManifest,
      markoraManifest,
      fusatourManifest,
      atralumeManifest,
      aivoraManifest,
    ];

    const seenIds = new Set<string>();
    for (const raw of manifests) {
      const res = validateProductManifest(raw, { allowLocal: false });
      expect(res.valid).toBe(true);
      expect(res.errors).toEqual([]);
      expect(res.product).toBeDefined();
      expect(seenIds.has(res.product!.id)).toBe(false);
      seenIds.add(res.product!.id);
    }

    expect(seenIds.has('identra')).toBe(false);
  });

  it('resolves hash, query, and relative tool routes safely and rejects cross-origin routes', () => {
    expect(resolveToolUrl('https://osmanjimenez.github.io/Fluxen/', '#/tool/pdf-merge')).toBe(
      'https://osmanjimenez.github.io/Fluxen/#/tool/pdf-merge',
    );
    expect(
      resolveToolUrl('https://atralume.osmanjimenez.dev/', '?path=/docs/foundations-overview--docs'),
    ).toBe('https://atralume.osmanjimenez.dev/?path=/docs/foundations-overview--docs');
    expect(resolveToolUrl('https://fusatour.osmanjimenez.dev/', 'categorias')).toBe(
      'https://fusatour.osmanjimenez.dev/categorias',
    );

    expect(resolveToolUrl('https://fusatour.osmanjimenez.dev/', 'https://evil.com/phish')).toBeNull();
    expect(resolveToolUrl('https://fusatour.osmanjimenez.dev/', 'javascript:alert(1)')).toBeNull();
    expect(resolveToolUrl('https://fusatour.osmanjimenez.dev/', '//evil.com/x')).toBeNull();
  });
});
