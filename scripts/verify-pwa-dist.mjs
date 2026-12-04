import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const expectedScope = process.argv[2] || '/';
const distDir = resolve(process.cwd(), 'dist/orbit/browser');
const errors = [];

function checkFile(relPath) {
  const full = resolve(distDir, relPath);
  if (!existsSync(full)) {
    errors.push(`Missing required dist file: ${relPath}`);
    return null;
  }
  return full;
}

const indexPath = checkFile('index.html');
const manifestPath = checkFile('manifest.webmanifest');
const swPath = checkFile('ngsw-worker.js');
const ngswJsonPath = checkFile('ngsw.json');
const capturePath = checkFile('pwa-capture.js');
const registryPath = checkFile('registry/apps.json');

if (indexPath) {
  const html = readFileSync(indexPath, 'utf8');
  if (!html.includes('rel="manifest"')) {
    errors.push('index.html does not declare a <link rel="manifest">');
  }
  if (!html.includes('pwa-capture.js')) {
    errors.push('index.html does not load pwa-capture.js');
  }
  const baseHrefRegex = new RegExp(`<base\\s+href="${expectedScope.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\s*/?>`, 'i');
  if (!baseHrefRegex.test(html)) {
    errors.push(`index.html base href does not match expected "${expectedScope}"`);
  }
}

if (manifestPath) {
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    if (manifest.scope !== expectedScope) {
      errors.push(`manifest.scope is "${manifest.scope}", expected "${expectedScope}"`);
    }
    if (manifest.start_url !== expectedScope) {
      errors.push(`manifest.start_url is "${manifest.start_url}", expected "${expectedScope}"`);
    }
    if (manifest.display !== 'standalone') {
      errors.push(`manifest.display is "${manifest.display}", expected "standalone"`);
    }
    for (const icon of manifest.icons ?? []) {
      const iconRel = icon.src.replace(/^\//, '');
      if (!existsSync(resolve(distDir, iconRel))) {
        errors.push(`Manifest icon missing in dist: ${icon.src}`);
      }
    }
  } catch (err) {
    errors.push(`Invalid JSON in manifest.webmanifest: ${err.message}`);
  }
}

if (registryPath) {
  try {
    const reg = JSON.parse(readFileSync(registryPath, 'utf8'));
    if (!Array.isArray(reg.applications) || reg.applications.length === 0) {
      errors.push('registry/apps.json has no applications');
    }
    for (const app of reg.applications ?? []) {
      for (const field of ['icon', 'cover']) {
        if (app[field]) {
          const assetRel = app[field].replace(/^\//, '');
          if (!existsSync(resolve(distDir, assetRel))) {
            errors.push(`Registry asset missing for "${app.id}" (${field}): ${app[field]}`);
          }
        }
      }
    }
  } catch (err) {
    errors.push(`Invalid JSON in registry/apps.json: ${err.message}`);
  }
}

if (!swPath || !ngswJsonPath || !capturePath) {
  // Already recorded
}

if (errors.length > 0) {
  console.error('[orbit] PWA dist verification FAILED:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log(`[orbit] PWA dist verification PASSED for scope "${expectedScope}" (${distDir})`);
