import { describe, expect, it } from 'vitest';
import { DEFAULT_ORBIT_STATE, migratePersistedState } from './local-storage.service';

describe('migratePersistedState (v1 -> v2 non-destructive)', () => {
  it('returns default v2 state for null or malformed input', () => {
    expect(migratePersistedState(null)).toEqual(DEFAULT_ORBIT_STATE);
    expect(migratePersistedState('corrupt')).toEqual(DEFAULT_ORBIT_STATE);
  });

  it('migrates Phase 1 v1 favorites, recents, and lastSession without data loss', () => {
    const migrated = migratePersistedState({
      schemaVersion: 1,
      theme: 'dark',
      cardDensity: 'compact',
      favorites: ['fluxen', 'ritvena', 'fluxen'],
      recents: [{ appId: 'trazena', lastOpenedAt: '2026-12-04T12:00:00Z' }],
      lastSession: {
        tabIds: ['trazena', 'fluxen'],
        activeTabId: 'fluxen',
        savedAt: '2026-12-04T12:00:00Z',
      },
    });

    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.theme).toBe('dark');
    expect(migrated.cardDensity).toBe('compact');
    expect(migrated.favorites).toEqual(['fluxen', 'ritvena']);
    expect(migrated.favoriteTools).toEqual([]);
    expect(migrated.lastSession?.tabs).toEqual([
      { productId: 'trazena' },
      { productId: 'fluxen' },
    ]);
    expect(migrated.lastSession?.activeSessionKey).toBe('product:fluxen');
  });

  it('preserves v2 favoriteTools and tool sessions', () => {
    const state = migratePersistedState({
      schemaVersion: 2,
      favoriteTools: ['tool:fluxen:pdf-merge', 'invalid-key', 'tool:fluxen:pdf-merge'],
      lastSession: {
        tabs: [{ productId: 'fluxen', toolId: 'pdf-merge' }],
        activeSessionKey: 'tool:fluxen:pdf-merge',
        savedAt: '2026-12-04T13:00:00Z',
      },
    });

    expect(state.favoriteTools).toEqual(['tool:fluxen:pdf-merge']);
    expect(state.lastSession?.tabs).toEqual([{ productId: 'fluxen', toolId: 'pdf-merge' }]);
  });
});
