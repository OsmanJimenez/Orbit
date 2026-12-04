import { Injectable } from '@angular/core';
import Fuse from 'fuse.js';
import { AppAction, OrbitApp } from '../../core/registry/app-registry.models';

export interface SearchMatch {
  readonly app: OrbitApp;
  readonly matchedAction?: AppAction;
  readonly score: number;
}

interface IndexedAppDoc {
  readonly app: OrbitApp;
  readonly nameNorm: string;
  readonly taglineNorm: string;
  readonly descriptionNorm: string;
  readonly categoryNorm: string;
  readonly keywordsNorm: readonly string[];
  readonly capabilitiesNorm: readonly string[];
  readonly actionsNorm: ReadonlyArray<{
    readonly action: AppAction;
    readonly nameNorm: string;
    readonly keywordsNorm: string;
  }>;
}

export function normalizeQuery(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

@Injectable({ providedIn: 'root' })
export class SearchService {
  private lastAppsRef: readonly OrbitApp[] | null = null;
  private fuse: Fuse<IndexedAppDoc> | null = null;
  private docs: IndexedAppDoc[] = [];

  search(apps: readonly OrbitApp[], rawQuery: string): readonly SearchMatch[] {
    const query = normalizeQuery(rawQuery);
    if (!query) {
      return apps.map((app) => ({ app, score: 0 }));
    }

    this.ensureIndex(apps);
    if (!this.fuse) return [];

    const results = this.fuse.search(query);
    return results.map((res) => ({
      app: res.item.app,
      matchedAction: this.findBestMatchingAction(res.item, query),
      score: res.score ?? 1,
    }));
  }

  private ensureIndex(apps: readonly OrbitApp[]): void {
    if (this.lastAppsRef === apps && this.fuse) return;
    this.lastAppsRef = apps;

    this.docs = apps.map((app) => ({
      app,
      nameNorm: normalizeQuery(app.name),
      taglineNorm: normalizeQuery(app.tagline),
      descriptionNorm: normalizeQuery(app.description),
      categoryNorm: normalizeQuery(app.category),
      keywordsNorm: app.keywords.map(normalizeQuery),
      capabilitiesNorm: app.capabilities.map(normalizeQuery),
      actionsNorm: app.actions.map((action) => ({
        action,
        nameNorm: normalizeQuery(action.name),
        keywordsNorm: action.keywords.map(normalizeQuery).join(' '),
      })),
    }));

    this.fuse = new Fuse(this.docs, {
      includeScore: true,
      threshold: 0.38,
      ignoreLocation: true,
      minMatchCharLength: 2,
      keys: [
        { name: 'nameNorm', weight: 3.0 },
        { name: 'actionsNorm.nameNorm', weight: 2.4 },
        { name: 'actionsNorm.keywordsNorm', weight: 2.2 },
        { name: 'keywordsNorm', weight: 2.0 },
        { name: 'taglineNorm', weight: 1.5 },
        { name: 'capabilitiesNorm', weight: 1.4 },
        { name: 'descriptionNorm', weight: 1.0 },
        { name: 'categoryNorm', weight: 0.9 },
      ],
    });
  }

  private findBestMatchingAction(doc: IndexedAppDoc, query: string): AppAction | undefined {
    const tokens = query.split(/\s+/).filter((t) => t.length >= 2);
    if (tokens.length === 0) return undefined;

    let bestAction: AppAction | undefined;
    let bestHits = 0;

    for (const entry of doc.actionsNorm) {
      const haystack = `${entry.nameNorm} ${entry.keywordsNorm}`;
      let hits = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) {
          hits += 1;
        }
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestAction = entry.action;
      }
    }

    return bestHits > 0 ? bestAction : undefined;
  }
}
