import { describe, expect, it } from 'vitest';
import rawRegistry from '../../../../public/registry/apps.json';
import { validateRegistryDocument } from './app-registry.validator';

describe('app-registry.validator', () => {
  it('validates the production public/registry/apps.json cleanly with zero errors', () => {
    const result = validateRegistryDocument(rawRegistry, { allowLocal: false });

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.applications.length).toBeGreaterThanOrEqual(7);
    expect(result.applications.some((a) => a.id === 'identra')).toBe(false);
  });

  it('rejects duplicate ids, unauthorized URLs, and unsupported schema versions', () => {
    const result = validateRegistryDocument(
      {
        schemaVersion: 2,
        applications: [
          {
            id: 'app-a',
            name: 'App A',
            description: 'Desc',
            url: 'https://osmanjimenez.github.io/Fluxen/',
            category: 'utilities',
          },
          {
            id: 'app-a',
            name: 'App A dup',
            description: 'Desc',
            url: 'https://osmanjimenez.github.io/Ritvena/',
            category: 'media',
          },
          {
            id: 'bad-url',
            name: 'Evil',
            description: 'Desc',
            url: 'https://untrusted.example.org/',
            category: 'utilities',
          },
        ],
      },
      { allowLocal: false },
    );

    expect(result.valid).toBe(false);
    expect(result.applications.length).toBe(1);
    expect(result.errors.some((e) => e.field === 'schemaVersion')).toBe(true);
    expect(result.errors.some((e) => e.appId === 'app-a' && e.field === 'id')).toBe(true);
    expect(result.errors.some((e) => e.appId === 'bad-url' && e.field === 'url')).toBe(true);
  });
});
