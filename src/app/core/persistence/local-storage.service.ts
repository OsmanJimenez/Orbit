import { Injectable } from '@angular/core';

export type OrbitTheme = 'system' | 'light' | 'dark';
export type CardDensity = 'comfortable' | 'compact';

export interface RecentAppEntry {
  readonly appId: string;
  readonly lastOpenedAt: string;
}

export interface PersistedSessionTab {
  readonly productId: string;
  readonly toolId?: string;
}

export interface PersistedSession {
  readonly tabs: readonly PersistedSessionTab[];
  readonly activeSessionKey: string | null;
  readonly savedAt: string;
}

export interface OrbitPersistedState {
  readonly schemaVersion: 2;
  readonly theme: OrbitTheme;
  readonly cardDensity: CardDensity;
  readonly favorites: readonly string[];
  readonly favoriteTools: readonly string[];
  readonly recents: readonly RecentAppEntry[];
  readonly lastSession: PersistedSession | null;
  readonly installBannerDismissedAt: string | null;
}

const STORAGE_KEY_V2 = 'orbit.state.v2';
const LEGACY_STORAGE_KEY_V1 = 'orbit.state.v1';

export const DEFAULT_ORBIT_STATE: OrbitPersistedState = {
  schemaVersion: 2,
  theme: 'system',
  cardDensity: 'comfortable',
  favorites: [],
  favoriteTools: [],
  recents: [],
  lastSession: null,
  installBannerDismissedAt: null,
};

export function migratePersistedState(raw: unknown): OrbitPersistedState {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ORBIT_STATE };
  }
  const obj = raw as Record<string, unknown>;

  const theme: OrbitTheme =
    obj['theme'] === 'light' || obj['theme'] === 'dark' || obj['theme'] === 'system'
      ? obj['theme']
      : 'system';

  const cardDensity: CardDensity =
    obj['cardDensity'] === 'compact' || obj['cardDensity'] === 'comfortable'
      ? obj['cardDensity']
      : 'comfortable';

  const favorites = Array.isArray(obj['favorites'])
    ? Array.from(
        new Set(
          obj['favorites'].filter((id): id is string => typeof id === 'string' && id.length > 0),
        ),
      )
    : [];

  const favoriteTools = Array.isArray(obj['favoriteTools'])
    ? Array.from(
        new Set(
          obj['favoriteTools'].filter(
            (key): key is string => typeof key === 'string' && key.startsWith('tool:'),
          ),
        ),
      )
    : [];

  const recents: RecentAppEntry[] = Array.isArray(obj['recents'])
    ? obj['recents']
        .filter(
          (item): item is RecentAppEntry =>
            !!item &&
            typeof item === 'object' &&
            typeof (item as Record<string, unknown>)['appId'] === 'string' &&
            typeof (item as Record<string, unknown>)['lastOpenedAt'] === 'string',
        )
        .slice(0, 12)
    : [];

  let lastSession: PersistedSession | null = null;
  if (obj['lastSession'] && typeof obj['lastSession'] === 'object') {
    const sess = obj['lastSession'] as Record<string, unknown>;
    const savedAt = typeof sess['savedAt'] === 'string' ? sess['savedAt'] : new Date().toISOString();

    if (Array.isArray(sess['tabs'])) {
      const tabs = sess['tabs']
        .filter(
          (t): t is PersistedSessionTab =>
            !!t &&
            typeof t === 'object' &&
            typeof (t as Record<string, unknown>)['productId'] === 'string',
        )
        .map((t) => ({
          productId: t.productId,
          toolId: typeof t.toolId === 'string' ? t.toolId : undefined,
        }));
      const activeSessionKey =
        typeof sess['activeSessionKey'] === 'string' ? sess['activeSessionKey'] : null;
      if (tabs.length > 0) {
        lastSession = { tabs, activeSessionKey, savedAt };
      }
    } else if (Array.isArray(sess['tabIds'])) {
      // Non-destructive migration from Phase 1 v1 session format
      const tabs: PersistedSessionTab[] = sess['tabIds']
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
        .map((productId) => ({ productId }));
      const activeTabId = typeof sess['activeTabId'] === 'string' ? sess['activeTabId'] : null;
      if (tabs.length > 0) {
        lastSession = {
          tabs,
          activeSessionKey: activeTabId ? `product:${activeTabId}` : null,
          savedAt,
        };
      }
    }
  }

  const installBannerDismissedAt =
    typeof obj['installBannerDismissedAt'] === 'string' ? obj['installBannerDismissedAt'] : null;

  return {
    schemaVersion: 2,
    theme,
    cardDensity,
    favorites,
    favoriteTools,
    recents,
    lastSession,
    installBannerDismissedAt,
  };
}

@Injectable({ providedIn: 'root' })
export class LocalStorageService {
  readState(): OrbitPersistedState {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_ORBIT_STATE };
    }
    try {
      const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
      if (rawV2) {
        return migratePersistedState(JSON.parse(rawV2));
      }
      // Seamless non-destructive migration from Phase 1 (orbit.state.v1)
      const rawV1 = window.localStorage.getItem(LEGACY_STORAGE_KEY_V1);
      if (rawV1) {
        const migrated = migratePersistedState(JSON.parse(rawV1));
        this.writeState(migrated);
        return migrated;
      }
      return { ...DEFAULT_ORBIT_STATE };
    } catch {
      return { ...DEFAULT_ORBIT_STATE };
    }
  }

  writeState(state: OrbitPersistedState): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state));
    } catch {
      // Ignore quota or privacy mode errors gracefully
    }
  }
}
