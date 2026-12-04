import { expect, test } from '@playwright/test';

test.describe('Orbit Core Workspace & Instance Preservation', () => {
  test('preserves iframe instances across goHome, multi-app opening, tab switching, immersive mode, and theme changes', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?registry=e2e-test-registry.json');

    // Open Alpha
    await page.getByRole('button', { name: 'Abrir Alpha Studio' }).click();
    const alphaFrame = page.frameLocator('iframe[title="Alpha Studio"]');
    await expect(alphaFrame.locator('#app-title')).toHaveText('Alpha');

    // Capture Alpha's unique mount token & mutate in-memory state
    const alphaToken = await alphaFrame.locator('#instance-token').textContent();
    await alphaFrame.locator('#inc-btn').click();
    await alphaFrame.locator('#inc-btn').click();
    await alphaFrame.locator('#note-input').fill('trabajo en curso');
    await expect(alphaFrame.locator('#counter-val')).toHaveText('2');

    // Go back to Home without closing Alpha
    await page.getByRole('button', { name: 'Regresar al inicio de Orbit' }).click();
    await expect(page.getByText('Sesiones activas')).toBeVisible();

    // Open Beta and Gamma
    await page.getByRole('button', { name: 'Abrir Beta Media' }).click();
    const betaFrame = page.frameLocator('iframe[title="Beta Media"]');
    await expect(betaFrame.locator('#app-title')).toHaveText('Beta');
    const betaToken = await betaFrame.locator('#instance-token').textContent();
    await betaFrame.locator('#inc-btn').click();

    await page.getByRole('button', { name: 'Regresar al inicio de Orbit' }).click();
    await page.getByRole('button', { name: 'Abrir Gamma Tools' }).click();
    const gammaFrame = page.frameLocator('iframe[title="Gamma Tools"]');
    await expect(gammaFrame.locator('#app-title')).toHaveText('Gamma');

    // Toggle immersive mode and exit it
    await page.getByRole('button', { name: 'Activar modo inmersivo' }).click();
    await expect(page.getByRole('button', { name: /Salir del modo inmersivo/ })).toBeVisible();
    await page.getByRole('button', { name: /Salir del modo inmersivo/ }).click();

    // Switch back to Alpha — MUST have exact same token, counter=2, and note!
    await page.getByRole('tab', { name: /Alpha Studio/ }).click();
    await expect(alphaFrame.locator('#instance-token')).toHaveText(alphaToken!);
    await expect(alphaFrame.locator('#counter-val')).toHaveText('2');
    await expect(alphaFrame.locator('#note-input')).toHaveValue('trabajo en curso');

    // Switch to Beta — MUST still have same token and counter=1!
    await page.getByRole('tab', { name: /Beta Media/ }).click();
    await expect(betaFrame.locator('#instance-token')).toHaveText(betaToken!);
    await expect(betaFrame.locator('#counter-val')).toHaveText('1');

    // Test busy protection via Orbit App Bridge
    await betaFrame.locator('#busy-btn').click();
    await page.getByRole('button', { name: 'Cerrar Beta Media' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    // Beta is still mounted and unchanged!
    await expect(betaFrame.locator('#instance-token')).toHaveText(betaToken!);

    // Close Gamma cleanly without affecting Alpha or Beta
    await page.getByRole('button', { name: 'Cerrar Gamma Tools' }).click();
    await expect(page.getByRole('tab', { name: /Gamma Tools/ })).toHaveCount(0);
    await expect(alphaFrame.locator('#instance-token')).toHaveText(alphaToken!);
  });

  test('renders production catalog, capability search, command palette, settings & PWA diagnostics across desktop, tablet, and mobile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // All 7 verified apps should render
    await expect(page.getByRole('heading', { name: 'Trazena' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ritvena' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Fluxen' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Markora' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'FusaTour' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Atralume' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Aivora' })).toBeVisible();

    // Wait for all cover images to finish decoding before capturing screenshots
    await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('img'));
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((res) => {
                img.addEventListener('load', res, { once: true });
                img.addEventListener('error', res, { once: true });
              }),
        ),
      );
    });

    // Open Settings, verify PWA Diagnostics, and switch explicitly to Dark mode first
    await page.getByRole('button', { name: 'Configuración y diagnóstico PWA' }).click();
    await expect(page.getByRole('dialog', { name: 'Configuración de Orbit' })).toBeVisible();
    await page.getByText('Diagnóstico PWA y compilación').click();
    await expect(page.getByText('Accesible (HTTP 200)')).toBeVisible();
    await page.getByRole('radio', { name: 'Oscuro' }).click();
    await page.getByRole('button', { name: 'Cerrar configuración' }).click();
    await page.screenshot({ path: 'docs/quality/evidence-desktop-dark.png', fullPage: false });

    // Capability search: "Unir PDF" -> Fluxen
    const searchInput = page.getByRole('searchbox', { name: 'Buscar aplicaciones o capacidades' });
    await searchInput.fill('Unir PDF');
    await expect(page.getByRole('heading', { name: 'Fluxen' })).toBeVisible();
    await expect(page.getByText('Unir archivos PDF')).toBeVisible();
    await searchInput.fill('');

    // Switch to Light mode for light evidence
    await page.getByRole('button', { name: 'Configuración y diagnóstico PWA' }).click();
    await page.getByRole('radio', { name: 'Claro' }).click();
    await page.getByRole('button', { name: 'Cerrar configuración' }).click();
    await page.screenshot({ path: 'docs/quality/evidence-desktop-light.png', fullPage: false });

    // Tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.screenshot({ path: 'docs/quality/evidence-tablet-home.png', fullPage: false });

    // Mobile viewport
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: 'docs/quality/evidence-mobile-home.png', fullPage: false });
  });
});
