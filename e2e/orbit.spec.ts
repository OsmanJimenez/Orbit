import { expect, test } from '@playwright/test';

test.describe('Orbit Phase 2 — NG0910-Free Runtime, Per-Tool Preservation & Discovery', () => {
  test('preserves per-tool iframe instances across goHome, tab switching, tab reordering, and immersive mode with zero NG0910 errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(String(err)));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?registry=e2e-fixtures/index.json');

    // Open Alpha Studio Product Sheet and launch Tool 1 ("Unir PDF")
    await page.getByRole('button', { name: 'Ficha y herramientas de Alpha Studio' }).click();
    await expect(page.getByRole('dialog', { name: 'Ficha de Alpha Studio' })).toBeVisible();
    await page.getByRole('button', { name: /Unir PDF/ }).first().click();

    const mergeFrame = page.frameLocator('iframe[title="Unir PDF"]');
    await expect(mergeFrame.locator('#app-title')).toHaveText('Alpha-Merge');

    const mergeToken = await mergeFrame.locator('#instance-token').textContent();
    await mergeFrame.locator('#inc-btn').click();
    await mergeFrame.locator('#inc-btn').click();
    await mergeFrame.locator('#note-input').fill('documentos cargados');
    await expect(mergeFrame.locator('#counter-val')).toHaveText('2');

    // Return Home and launch Tool 2 ("Comprimir PDF") as a second independent per-tool tab
    await page.getByRole('button', { name: 'Regresar al inicio de Orbit' }).click();
    await expect(page.getByText('Continuar trabajando')).toBeVisible();

    await page.getByRole('button', { name: 'Ficha y herramientas de Alpha Studio' }).click();
    await page.getByRole('button', { name: /Comprimir PDF/ }).first().click();
    const compressFrame = page.frameLocator('iframe[title="Comprimir PDF"]');
    await expect(compressFrame.locator('#app-title')).toHaveText('Alpha-Compress');
    const compressToken = await compressFrame.locator('#instance-token').textContent();
    await compressFrame.locator('#inc-btn').click();

    // Reorder logical tabs (move Comprimir PDF left) — MUST NOT reload either iframe!
    await page.getByRole('tab', { name: /Comprimir PDF/ }).hover();
    await page.getByRole('button', { name: 'Mover Comprimir PDF a la izquierda' }).click();

    // Toggle immersive mode and exit
    await page.getByRole('button', { name: 'Activar modo inmersivo' }).click();
    await page.getByRole('button', { name: /Salir del modo inmersivo/ }).click();

    // Switch back to Unir PDF — exact same instance token, counter=2, and unsaved input!
    await page.getByRole('tab', { name: /Unir PDF/ }).click();
    await expect(mergeFrame.locator('#instance-token')).toHaveText(mergeToken!);
    await expect(mergeFrame.locator('#counter-val')).toHaveText('2');
    await expect(mergeFrame.locator('#note-input')).toHaveValue('documentos cargados');

    // Switch back to Comprimir PDF — exact same instance token and counter=1!
    await page.getByRole('tab', { name: /Comprimir PDF/ }).click();
    await expect(compressFrame.locator('#instance-token')).toHaveText(compressToken!);
    await expect(compressFrame.locator('#counter-val')).toHaveText('1');

    // Test APP_BUSY close protection
    await compressFrame.locator('#busy-btn').click();
    await page.getByRole('button', { name: 'Cerrar Comprimir PDF' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(compressFrame.locator('#instance-token')).toHaveText(compressToken!);

    // Assert zero NG0910 or NG0913 runtime errors
    expect(consoleErrors.filter((e) => e.includes('NG0910') || e.includes('NG0913'))).toEqual([]);
  });

  test('loads production modular catalog, Fuse.js tool search, dynamic product sheet, and visual evidence', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Fluxen' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ritvena' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Trazena' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Markora' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'FusaTour' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Atralume' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Aivora' })).toBeVisible();

    // Switch to Dark mode and wait for transitions
    await page.getByRole('button', { name: 'Configuración y diagnóstico PWA' }).click();
    await page.getByRole('radio', { name: 'Oscuro' }).click();
    await page.getByRole('button', { name: 'Cerrar configuración' }).click();
    await page.waitForTimeout(220);
    await page.screenshot({ path: 'docs/quality/evidence-desktop-dark.png', fullPage: false });

    // Search multilevel: "unir pdf" -> Fluxen tool card
    const searchInput = page.getByRole('searchbox', { name: 'Buscar aplicaciones o herramientas' });
    await searchInput.fill('unir pdf');
    await expect(page.getByText('Herramientas coincidentes')).toBeVisible();
    await expect(page.getByRole('button', { name: /Unir y organizar PDF/ }).first()).toBeVisible();
    await page.screenshot({ path: 'docs/quality/evidence-phase2-search.png', fullPage: false });
    await searchInput.fill('');

    // Open Fluxen Dynamic Product Sheet and star a tool
    await page.getByRole('button', { name: 'Ficha y herramientas de Fluxen' }).click();
    await expect(page.getByRole('dialog', { name: 'Ficha de Fluxen' })).toBeVisible();
    await expect(page.getByText('Herramientas PDF')).toBeVisible();
    await page.getByRole('button', { name: 'Favorito Unir y organizar PDF' }).click();
    await page.screenshot({ path: 'docs/quality/evidence-phase2-product-sheet.png', fullPage: false });
    await page.getByRole('button', { name: 'Cerrar ficha' }).click();

    // Favorite tools strip should now appear on Home
    await expect(page.getByRole('heading', { name: 'Herramientas favoritas' })).toBeVisible();

    expect(consoleErrors.filter((e) => e.includes('NG0910') || e.includes('NG0913'))).toEqual([]);
  });
});
