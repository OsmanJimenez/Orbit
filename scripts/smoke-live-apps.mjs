import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const srv = spawn('node', ['scripts/serve-dist.mjs', '4353'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('console', (m) => {
  console.log(`[CONSOLE ${m.type()}]`, m.text());
  if (m.type() === 'error') errors.push(m.text());
});
page.on('requestfailed', (req) => {
  console.log('[REQ FAILED]', req.url(), req.failure()?.errorText);
});
page.on('response', (res) => {
  if (res.url().includes('Fluxen') || res.url().includes('Ritvena') || res.url().includes('fusatour')) {
    console.log('[RESPONSE]', res.status(), res.url());
  }
});

try {
  await page.goto('http://127.0.0.1:4353/');
  await page.getByRole('button', { name: 'Configuración y diagnóstico PWA' }).click();
  await page.getByRole('radio', { name: 'Oscuro' }).click();
  await page.getByRole('button', { name: 'Cerrar configuración' }).click();

  await page.getByRole('button', { name: 'Abrir Fluxen' }).click();
  await page.waitForTimeout(3500);
  const fluxenText = await page
    .frameLocator('iframe[title="Fluxen"]')
    .locator('body')
    .innerText()
    .catch(() => 'CROSS_ORIGIN_OR_EMPTY');
  console.log('FLUXEN:', fluxenText.length, fluxenText.slice(0, 90).replace(/\s+/g, ' '));
  await page.screenshot({ path: 'docs/quality/evidence-phase2-live-workspace.png' });

  await page.getByRole('button', { name: 'Regresar al inicio de Orbit' }).click();
  await page.getByRole('button', { name: 'Abrir Ritvena' }).click();
  await page.waitForTimeout(3500);
  const ritvenaText = await page
    .frameLocator('iframe[title="Ritvena"]')
    .locator('body')
    .innerText()
    .catch(() => 'CROSS_ORIGIN_OR_EMPTY');
  console.log('RITVENA:', ritvenaText.length, ritvenaText.slice(0, 90).replace(/\s+/g, ' '));

  const ngErrors = errors.filter((e) => e.includes('NG0910') || e.includes('NG0913'));
  console.log('NG0910/NG0913 ERRORS:', ngErrors);
} finally {
  await browser.close();
  srv.kill();
}
