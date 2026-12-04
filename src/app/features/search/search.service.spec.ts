import { describe, expect, it } from 'vitest';
import aivoraManifest from '../../../../public/registry/products/aivora.json';
import atralumeManifest from '../../../../public/registry/products/atralume.json';
import fluxenManifest from '../../../../public/registry/products/fluxen.json';
import fusatourManifest from '../../../../public/registry/products/fusatour.json';
import markoraManifest from '../../../../public/registry/products/markora.json';
import ritvenaManifest from '../../../../public/registry/products/ritvena.json';
import trazenaManifest from '../../../../public/registry/products/trazena.json';
import { OrbitApp } from '../../core/registry/app-registry.models';
import { validateProductManifest } from '../../core/registry/app-registry.validator';
import { SearchService, buildHighlightSegments, normalizeQuery } from './search.service';

describe('SearchService (Fuse.js multilevel relevance)', () => {
  const apps: OrbitApp[] = [
    fluxenManifest,
    ritvenaManifest,
    trazenaManifest,
    markoraManifest,
    fusatourManifest,
    atralumeManifest,
    aivoraManifest,
  ].map((m) => validateProductManifest(m, { allowLocal: false }).product!);

  const service = new SearchService();

  it('normalizes Spanish diacritics and case', () => {
    expect(normalizeQuery('  Recortar Vídeo Música Fusagasugá  ')).toBe(
      'recortar video musica fusagasuga',
    );
  });

  const relevanceCases: Array<{
    query: string;
    expectedProductId: string;
    expectedToolId?: string;
  }> = [
    { query: 'unir pdf', expectedProductId: 'fluxen', expectedToolId: 'pdf-merge' },
    { query: 'fusionar documentos', expectedProductId: 'fluxen', expectedToolId: 'pdf-merge' },
    { query: 'comprimir pdf', expectedProductId: 'fluxen' },
    { query: 'cortar video', expectedProductId: 'ritvena', expectedToolId: 'trim' },
    { query: 'recortar vídeo', expectedProductId: 'ritvena', expectedToolId: 'trim' },
    { query: 'agregar musica', expectedProductId: 'ritvena', expectedToolId: 'music' },
    { query: 'ritvna', expectedProductId: 'ritvena' },
    { query: 'fluxn', expectedProductId: 'fluxen' },
    { query: 'markdown', expectedProductId: 'markora' },
    { query: 'notas', expectedProductId: 'trazena' },
    { query: 'angular', expectedProductId: 'atralume' },
  ];

  for (const tc of relevanceCases) {
    it(`surfaces "${tc.expectedProductId}"${tc.expectedToolId ? ` (${tc.expectedToolId})` : ''} for "${tc.query}"`, () => {
      const results = service.searchAll(apps, tc.query);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].app.id).toBe(tc.expectedProductId);
      if (tc.expectedToolId) {
        const topTools = results.slice(0, 3);
        expect(
          topTools.some((r) => r.kind === 'tool' && r.tool.id === tc.expectedToolId),
        ).toBe(true);
      }
    });
  }

  it('returns empty results for unrelated gibberish and highlights matched spans safely', () => {
    expect(service.searchAll(apps, 'xyzqwertynomatch999')).toEqual([]);
    const segs = buildHighlightSegments('Unir PDF', [[0, 3]]);
    expect(segs).toEqual([
      { text: 'Unir', matched: true },
      { text: ' PDF', matched: false },
    ]);
  });
});
