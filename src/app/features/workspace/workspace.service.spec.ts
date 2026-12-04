import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { beforeAll, describe, expect, it } from 'vitest';
import { OrbitApp } from '../../core/registry/app-registry.models';
import { WorkspaceService } from './workspace.service';

let testEnvInitialized = false;

function ensureTestEnv(): void {
  if (testEnvInitialized) return;
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  testEnvInitialized = true;
}

function makeApp(id: string): OrbitApp {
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
    launchMode: 'embedded',
    compatibility: 'compatible',
    iframePermissions: { allow: [], sandbox: ['allow-scripts', 'allow-same-origin'] },
    keywords: [],
    capabilities: [],
    actions: [],
  };
}

describe('WorkspaceService', () => {
  beforeAll(() => ensureTestEnv());

  function createWorkspace(): WorkspaceService {
    window.localStorage.clear();
    TestBed.resetTestingModule();
    return TestBed.inject(WorkspaceService);
  }

  it('preserves mounted instances across goHome, multi-app opening, and tab switching', () => {
    const ws = createWorkspace();
    const trazena = makeApp('trazena');
    const ritvena = makeApp('ritvena');
    const fluxen = makeApp('fluxen');

    ws.openApp(trazena);
    const trazenaInstanceId = ws.tabs()[0].instanceId;
    ws.markFrameLoaded('trazena', trazenaInstanceId);
    expect(ws.activeTab()?.state).toBe('active');

    // Return home — Trazena must remain mounted with the exact same instanceId
    ws.goHome();
    expect(ws.viewMode()).toBe('catalog');
    expect(ws.tabs().length).toBe(1);
    expect(ws.tabs()[0].instanceId).toBe(trazenaInstanceId);
    expect(ws.tabs()[0].state).toBe('background');

    // Open Ritvena and Fluxen
    ws.openApp(ritvena);
    ws.openApp(fluxen);
    expect(ws.tabs().map((t) => t.appId)).toEqual(['trazena', 'ritvena', 'fluxen']);

    // Switch back to Trazena — must reuse exact same instanceId (no reload)
    ws.openApp(trazena);
    expect(ws.viewMode()).toBe('workspace');
    expect(ws.activeTabId()).toBe('trazena');
    expect(ws.tabs().find((t) => t.appId === 'trazena')?.instanceId).toBe(trazenaInstanceId);
  });

  it('reorders tabs, reloads with a new instanceId, and protects busy/dirty tabs', () => {
    const ws = createWorkspace();
    ws.openApp(makeApp('trazena'));
    ws.openApp(makeApp('ritvena'));

    ws.moveTab('ritvena', 'left');
    expect(ws.tabs().map((t) => t.appId)).toEqual(['ritvena', 'trazena']);

    const oldId = ws.tabs()[0].instanceId;
    ws.reloadTab('ritvena');
    expect(ws.tabs()[0].instanceId).not.toBe(oldId);

    ws.applyBridgeState('ritvena', { state: 'busy', busyReason: 'Exportando MP4' });
    const check = ws.requiresCloseConfirmation('ritvena');
    expect(check.confirm).toBe(true);
    expect(check.reason).toContain('Exportando MP4');

    ws.closeTab('ritvena');
    expect(ws.tabs().map((t) => t.appId)).toEqual(['trazena']);
    expect(ws.activeTabId()).toBe('trazena');
  });
});
