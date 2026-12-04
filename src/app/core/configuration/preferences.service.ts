import { Injectable, computed, effect, inject, signal } from '@angular/core';
import {
  CardDensity,
  LocalStorageService,
  OrbitPersistedState,
  OrbitTheme,
  PersistedSession,
} from '../persistence/local-storage.service';

@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly storage = inject(LocalStorageService);
  private readonly _state = signal<OrbitPersistedState>(this.storage.readState());
  private readonly _online = signal<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  readonly state = this._state.asReadonly();
  readonly theme = computed(() => this._state().theme);
  readonly cardDensity = computed(() => this._state().cardDensity);
  readonly favorites = computed(() => this._state().favorites);
  readonly favoriteSet = computed(() => new Set(this._state().favorites));
  readonly favoriteTools = computed(() => this._state().favoriteTools);
  readonly favoriteToolSet = computed(() => new Set(this._state().favoriteTools));
  readonly recents = computed(() => this._state().recents);
  readonly lastSession = computed(() => this._state().lastSession);
  readonly installBannerDismissedAt = computed(() => this._state().installBannerDismissedAt);
  readonly online = this._online.asReadonly();

  constructor() {
    effect(() => {
      const current = this._state();
      this.storage.writeState(current);
      this.applyThemeToDocument(current.theme);
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this._online.set(true));
      window.addEventListener('offline', () => this._online.set(false));
    }
  }

  setTheme(theme: OrbitTheme): void {
    this._state.update((s) => ({ ...s, theme }));
  }

  cycleTheme(): void {
    const order: readonly OrbitTheme[] = ['system', 'dark', 'light'];
    const next = order[(order.indexOf(this.theme()) + 1) % order.length];
    this.setTheme(next);
  }

  setCardDensity(cardDensity: CardDensity): void {
    this._state.update((s) => ({ ...s, cardDensity }));
  }

  toggleFavorite(appId: string): void {
    this._state.update((s) => {
      const exists = s.favorites.includes(appId);
      const favorites = exists
        ? s.favorites.filter((id) => id !== appId)
        : [...s.favorites, appId];
      return { ...s, favorites };
    });
  }

  isFavorite(appId: string): boolean {
    return this.favoriteSet().has(appId);
  }

  toggleFavoriteTool(toolKey: string): void {
    this._state.update((s) => {
      const exists = s.favoriteTools.includes(toolKey);
      const favoriteTools = exists
        ? s.favoriteTools.filter((k) => k !== toolKey)
        : [...s.favoriteTools, toolKey];
      return { ...s, favoriteTools };
    });
  }

  isFavoriteTool(toolKey: string): boolean {
    return this.favoriteToolSet().has(toolKey);
  }

  recordRecent(appId: string): void {
    const now = new Date().toISOString();
    this._state.update((s) => {
      const filtered = s.recents.filter((entry) => entry.appId !== appId);
      return {
        ...s,
        recents: [{ appId, lastOpenedAt: now }, ...filtered].slice(0, 8),
      };
    });
  }

  saveSession(session: PersistedSession | null): void {
    this._state.update((s) => ({ ...s, lastSession: session }));
  }

  dismissInstallBanner(): void {
    this._state.update((s) => ({
      ...s,
      installBannerDismissedAt: new Date().toISOString(),
    }));
  }

  resolveEffectiveTheme(): 'light' | 'dark' {
    const pref = this.theme();
    if (pref === 'light' || pref === 'dark') return pref;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return 'light';
  }

  private applyThemeToDocument(theme: OrbitTheme): void {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-atr-theme', theme);
    const effective = this.resolveEffectiveTheme();
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', effective === 'dark' ? '#0B0F17' : '#F6F7F9');
    }
  }
}
