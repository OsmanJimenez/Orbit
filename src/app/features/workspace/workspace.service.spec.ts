import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { beforeAll, describe, expect, it } from 'vitest';
import { InstancePolicy, OrbitApp, ProductTool } from '../../core/registry/app-registry.models';
import { WorkspaceService } from './workspace.service';

let testEnvInitialized = false;

function ensureTestEnv(): void {
  if (testEnvInitialized) return;
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  testEnvInitialized = true;
}

function makeTool(productId: string, toolId: string, route: string): ProductTool {
  return {
    id: toolId,
    key: `tool:${productId}:${toolId}`,
    productId,
    productName: productId.toUpperCase(),
    productIcon: `assets/apps/${productId}/icon.svg`,
    productAccentColor: '#2563EB',
    groupId: 'main',
    groupName: 'Main',
    name: toolId,
    description: `${toolId} desc`,
    route,
    resolvedUrl: `https://osmanjimenez.github.io/${productId}/${route}`,
    executable: true,
    keywords: [],
  };
}

function makeApp(id: string, policy: InstancePolicy = 'per-product'): OrbitApp {
  const tools = [makeTool(id, 'tool-a', '#/a'), makeTool(id, 'tool-b', '#/b')];
  return {
    id,
    name: id.toUpperCase(),
    tagline: `${id} tagline`,
    description: `${id} description`,
    url: `https://osmanjimenez.github.io/${id}/`,
    origin: 'https://osmanjimenez.github.io',
    category: 'utilities',
    icon: `assets/apps/${id}/icon.svg`,
    cover: `assets/apps/${id}/cover.svg`,
    accentColor: '#2563EB',
    launch: {
      type: 'iframe',
      instancePolicy: policy,
      securityProfile: 'standard-tool',
    },
    compatibility: 'compatible',
    keywords: [],
    capabilities: [],
    groups: [{ id: 'main', name: 'Main', tools }],
    tools,
  };
}

describe('WorkspaceService (Phase 2 per-product & per-tool)', () => {
  beforeAll(() => ensureTestEnv());

  function createWorkspace(): WorkspaceService {
    window.localStorage.clear();
    TestBed.resetTestingModule();
    return TestBed.inject(WorkspaceService);
  }

  it('supports independent per-tool sessions while keeping physical DOM order immutable on reorder', () => {
    const ws = createWorkspace();
    const fluxen = makeApp('fluxen', 'per-tool');

    ws.openTool(fluxen, fluxen.tools[0]);
    ws.openTool(fluxen, fluxen.tools[1]);

    expect(ws.tabs().map((t) => t.sessionKey)).toEqual([
      'tool:fluxen:tool-a',
      'tool:fluxen:tool-b',
    ]);

    const domOrderBefore = ws.domOrderedTabs().map((t) => t.instanceId);

    // Reorder logical tabs — physical DOM order MUST remain unchanged!
    ws.moveTab('tool:fluxen:tool-b', 'left');
    expect(ws.tabs().map((t) => t.sessionKey)).toEqual([
      'tool:fluxen:tool-b',
      'tool:fluxen:tool-a',
    ]);
    expect(ws.domOrderedTabs().map((t) => t.instanceId)).toEqual(domOrderBefore);
  });

  it('protects per-product apps from clobbering existing mounted instances', () => {
    const ws = createWorkspace();
    const trazena = makeApp('trazena', 'per-product');

    ws.openTool(trazena, trazena.tools[0]);
    const initialInstanceId = ws.tabs()[0].instanceId;
    const initialLaunchUrl = ws.tabs()[0].launchUrl;

    // Opening another tool of a per-product app focuses existing instance without changing src
    ws.openTool(trazena, trazena.tools[1]);
    expect(ws.tabs().length).toBe(1);
    expect(ws.tabs()[0].instanceId).toBe(initialInstanceId);
    expect(ws.tabs()[0].launchUrl).toBe(initialLaunchUrl);
  });

  it('protects busy/dirty tabs before closing and allows reload with a new instanceId', () => {
    const ws = createWorkspace();
    const ritvena = makeApp('ritvena', 'per-tool');

    ws.openApp(ritvena);
    const key = 'product:ritvena';
    const oldId = ws.tabs()[0].instanceId;
    ws.reloadTab(key);
    expect(ws.tabs()[0].instanceId).not.toBe(oldId);

    ws.applyBridgeState(key, { state: 'busy', busyReason: 'Exportando MP4' });
    const check = ws.requiresCloseConfirmation(key);
    expect(check.confirm).toBe(true);
    expect(check.reason).toContain('Exportando MP4');
  });
});
