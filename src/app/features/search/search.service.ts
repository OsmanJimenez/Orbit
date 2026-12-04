import { Injectable } from '@angular/core';
import Fuse, { RangeTuple } from 'fuse.js';
import { OrbitApp, ProductTool } from '../../core/registry/app-registry.models';

export interface HighlightSegment {
  readonly text: string;
  readonly matched: boolean;
}

export interface ProductSearchResult {
  readonly kind: 'product';
  readonly id: string; // "product:<id>"
  readonly app: OrbitApp;
  readonly matchedTool?: ProductTool;
  readonly titleSegments: readonly HighlightSegment[];
  readonly score: number;
}

export interface ToolSearchResult {
  readonly kind: 'tool';
  readonly id: string; // "tool:<productId>:<toolId>"
  readonly app: OrbitApp;
  readonly tool: ProductTool;
  readonly titleSegments: readonly HighlightSegment[];
  readonly score: number;
}

export type UnifiedSearchResult = ProductSearchResult | ToolSearchResult;

interface SearchIndexEntry {
  readonly id: string;
  readonly kind: 'product' | 'tool';
  readonly app: OrbitApp;
  readonly tool?: ProductTool;
  readonly name: string;
  readonly nameNorm: string;
  readonly keywordsNorm: readonly string[];
  readonly productNameNorm: string;
  readonly descriptionNorm: string;
  readonly categoryNorm: string;
}

export function normalizeQuery(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function buildHighlightSegments(
  original: string,
  indices: readonly RangeTuple[] | undefined,
): readonly HighlightSegment[] {
  if (!indices || indices.length === 0) {
    return [{ text: original, matched: false }];
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const [start, end] of indices) {
    if (start > cursor) {
      segments.push({ text: original.slice(cursor, start), matched: false });
    }
    const clampedEnd = Math.min(original.length - 1, end);
    if (start <= clampedEnd) {
      segments.push({ text: original.slice(start, clampedEnd + 1), matched: true });
      cursor = clampedEnd + 1;
    }
  }

  if (cursor < original.length) {
    segments.push({ text: original.slice(cursor), matched: false });
  }

  return segments.length > 0 ? segments : [{ text: original, matched: false }];
}

@Injectable({ providedIn: 'root' })
export class SearchService {
  private lastAppsRef: readonly OrbitApp[] | null = null;
  private fuse: Fuse<SearchIndexEntry> | null = null;
  private entries: SearchIndexEntry[] = [];

  /**
   * Multilevel search returning ranked products and tools together.
   * Exact/near-exact tool matches surface directly above broad product matches.
   */
  searchAll(apps: readonly OrbitApp[], rawQuery: string): readonly UnifiedSearchResult[] {
    const query = normalizeQuery(rawQuery);
    if (!query) {
      return apps.map((app) => ({
        kind: 'product',
        id: `product:${app.id}`,
        app,
        titleSegments: [{ text: app.name, matched: false }],
        score: 0,
      }));
    }

    this.ensureIndex(apps);
    if (!this.fuse) return [];

    const rawMatches = this.fuse.search(query);
    return rawMatches.map((res): UnifiedSearchResult => {
      const nameMatch = res.matches?.find((m) => m.key === 'nameNorm');
      const titleSegments = buildHighlightSegments(res.item.name, nameMatch?.indices);
      const score = res.score ?? 1;

      if (res.item.kind === 'tool' && res.item.tool) {
        return {
          kind: 'tool',
          id: res.item.id,
          app: res.item.app,
          tool: res.item.tool,
          titleSegments,
          score,
        };
      }

      return {
        kind: 'product',
        id: res.item.id,
        app: res.item.app,
        titleSegments,
        score,
      };
    });
  }

  /**
   * Returns deduplicated product matches for the catalog grid, attaching the best matched tool if any.
   */
  searchProducts(apps: readonly OrbitApp[], rawQuery: string): readonly ProductSearchResult[] {
    const query = normalizeQuery(rawQuery);
    if (!query) {
      return apps.map((app) => ({
        kind: 'product',
        id: `product:${app.id}`,
        app,
        titleSegments: [{ text: app.name, matched: false }],
        score: 0,
      }));
    }

    const unified = this.searchAll(apps, query);
    const byProduct = new Map<string, ProductSearchResult>();

    for (const hit of unified) {
      const existing = byProduct.get(hit.app.id);
      if (!existing) {
        byProduct.set(hit.app.id, {
          kind: 'product',
          id: `product:${hit.app.id}`,
          app: hit.app,
          matchedTool: hit.kind === 'tool' ? hit.tool : undefined,
          titleSegments:
            hit.kind === 'product'
              ? hit.titleSegments
              : [{ text: hit.app.name, matched: false }],
          score: hit.score,
        });
      } else if (hit.kind === 'tool' && !existing.matchedTool) {
        byProduct.set(hit.app.id, {
          ...existing,
          matchedTool: hit.tool,
        });
      }
    }

    return Array.from(byProduct.values()).sort((a, b) => a.score - b.score);
  }

  /**
   * Searches tools strictly within a single product (used inside Dynamic Product Sheets).
   */
  searchProductTools(app: OrbitApp, rawQuery: string): readonly ToolSearchResult[] {
    const query = normalizeQuery(rawQuery);
    if (!query) {
      return app.tools.map((tool) => ({
        kind: 'tool',
        id: tool.key,
        app,
        tool,
        titleSegments: [{ text: tool.name, matched: false }],
        score: 0,
      }));
    }

    return this.searchAll([app], query).filter(
      (hit): hit is ToolSearchResult => hit.kind === 'tool',
    );
  }

  private ensureIndex(apps: readonly OrbitApp[]): void {
    if (this.lastAppsRef === apps && this.fuse) return;
    this.lastAppsRef = apps;

    const entries: SearchIndexEntry[] = [];
    for (const app of apps) {
      entries.push({
        id: `product:${app.id}`,
        kind: 'product',
        app,
        name: app.name,
        nameNorm: normalizeQuery(app.name),
        keywordsNorm: app.keywords.map(normalizeQuery),
        productNameNorm: normalizeQuery(app.name),
        descriptionNorm: normalizeQuery(`${app.tagline} ${app.description}`),
        categoryNorm: normalizeQuery(app.category),
      });

      for (const tool of app.tools) {
        entries.push({
          id: tool.key,
          kind: 'tool',
          app,
          tool,
          name: tool.name,
          nameNorm: normalizeQuery(tool.name),
          keywordsNorm: tool.keywords.map(normalizeQuery),
          productNameNorm: normalizeQuery(app.name),
          descriptionNorm: normalizeQuery(`${tool.description} ${tool.groupName}`),
          categoryNorm: normalizeQuery(app.category),
        });
      }
    }

    this.entries = entries;
    this.fuse = new Fuse(this.entries, {
      includeScore: true,
      includeMatches: true,
      ignoreLocation: true,
      threshold: 0.35,
      minMatchCharLength: 2,
      keys: [
        { name: 'nameNorm', weight: 0.4 },
        { name: 'keywordsNorm', weight: 0.25 },
        { name: 'productNameNorm', weight: 0.15 },
        { name: 'descriptionNorm', weight: 0.15 },
        { name: 'categoryNorm', weight: 0.05 },
      ],
    });
  }
}
