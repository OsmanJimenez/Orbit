import { describe, expect, it } from 'vitest';
import { DEFAULT_ORBIT_STATE, migratePersistedState } from './local-storage.service';

describe('migratePersistedState', () => {
  it('returns default state for null or malformed input', () => {
    expect(migratePersistedState(null)).toEqual(DEFAULT_ORBIT_STATE);
    expect(migratePersistedState('corrupt')).toEqual(DEFAULT_ORBIT_STATE);
  });

  it('migrates valid fields, deduplicates favorites, and sanitizes invalid values', () => {
    const state = migratePersistedState({
      schemaVersion: 1,
      theme: 'dark',
      cardDensity: 'compact',
      favorites: ['fluxen', 'ritvena', 'fluxen', 42, ''],
      recents: [
        { appId: 'trazena', lastOpenedAt: '2026-12-04T12:00:00Z' },
        { invalid: true },
      ],
      lastSession: {
        tabIds: ['trazena', 'fluxen'],
        activeTabId: 'fluxen',
        savedAt: '2026-12-04T12:00:00Z',
      },
    });

    expect(state.theme).toBe('dark');
    expect(state.cardDensity).toBe('compact');
    expect(state.favorites).toEqual(['fluxen', 'ritvena']);
    expect(state.recents).toEqual([{ appId: 'trazena', lastOpenedAt: '2026-12-04T12:00:00Z' }]);
    expect(state.lastSession?.tabIds).toEqual(['trazena', 'fluxen']);
    expect(state.lastSession?.activeTabId).toBe('fluxen');
  });
});
