import { describe, expect, it } from 'vitest';
import rawRegistry from '../../../../public/registry/apps.json';
import { validateRegistryDocument } from '../../core/registry/app-registry.validator';
import { SearchService, normalizeQuery } from './search.service';

describe('SearchService', () => {
  const { applications } = validateRegistryDocument(rawRegistry, { allowLocal: false });
  const service = new SearchService();

  it('normalizes Spanish diacritics and case', () => {
    expect(normalizeQuery('  Cortar Vídeo Música Fusagasugá  ')).toBe(
      'cortar video musica fusagasuga',
    );
  });

  const expectedQueries: Array<[string, string]> = [
    ['Unir PDF', 'fluxen'],
    ['Comprimir documentos', 'fluxen'],
    ['Cortar vídeo', 'ritvena'],
    ['Agregar música', 'ritvena'],
    ['Editar Markdown', 'markora'],
    ['Guardar conocimiento', 'trazena'],
    ['Componentes Angular', 'atralume'],
    ['Turismo Fusagasugá', 'fusatour'],
    ['skills arquetipos', 'aivora'],
  ];

  for (const [query, expectedAppId] of expectedQueries) {
    it(`ranks "${expectedAppId}" first for capability query "${query}"`, () => {
      const results = service.search(applications, query);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].app.id).toBe(expectedAppId);
    });
  }

  it('handles reasonable typos and accentless queries', () => {
    const typoResults = service.search(applications, 'markdwon');
    expect(typoResults[0]?.app.id).toBe('markora');

    const accentless = service.search(applications, 'fusagasuga');
    expect(accentless[0]?.app.id).toBe('fusatour');
  });
});
