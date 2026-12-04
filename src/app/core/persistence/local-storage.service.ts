import { Injectable } from '@angular/core';

export type OrbitTheme = 'system' | 'light' | 'dark';
export type CardDensity = 'comfortable' | 'compact';

export interface RecentAppEntry {
  readonly appId: string;
  readonly lastOpenedAt: string;
}

export interface PersistedSession {
  readonly tabIds: readonly string[];
  readonly activeTabId: string | null;
  readonly savedAt: string;
}

export interface OrbitPersistedState {
  readonly schemaVersion: 1;
  readonly theme: OrbitTheme;
  readonly cardDensity: CardDensity;
  readonly favorites: readonly string[];
  readonly recents: readonly RecentAppEntry[];
  readonly lastSession: PersistedSession | null;
  readonly installBannerDismissedAt: string | null;
}

const STORAGE_KEY = 'orbit.state.v1';

export const DEFAULT_ORBIT_STATE: OrbitPersistedState = {
  schemaVersion: 1,
  theme: 'system',
  cardDensity: 'comfortable',
  favorites: [],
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
    const tabIds = Array.isArray(sess['tabIds'])
      ? sess['tabIds'].filter((id): id is string => typeof id === 'string' && id.length > 0)
      : [];
    const activeTabId = typeof sess['activeTabId'] === 'string' ? sess['activeTabId'] : null;
    const savedAt = typeof sess['savedAt'] === 'string' ? sess['savedAt'] : new Date().toISOString();
    if (tabIds.length > 0) {
      lastSession = { tabIds, activeTabId, savedAt };
    }
  }

  const installBannerDismissedAt =
    typeof obj['installBannerDismissedAt'] === 'string' ? obj['installBannerDismissedAt'] : null;

  return {
    schemaVersion: 1,
    theme,
    cardDensity,
    favorites,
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
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_ORBIT_STATE };
      return migratePersistedState(JSON.parse(raw));
    } catch {
      return { ...DEFAULT_ORBIT_STATE };
    }
  }

  writeState(state: OrbitPersistedState): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota or privacy mode errors gracefully
    }
  }
}
