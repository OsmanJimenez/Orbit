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
const registryIndexPath = checkFile('registry/index.json');

if (indexPath) {
  const html = readFileSync(indexPath, 'utf8');
  if (!html.includes('rel="manifest"')) {
    errors.push('index.html does not declare a <link rel="manifest">');
  }
  if (!html.includes('pwa-capture.js')) {
    errors.push('index.html does not load pwa-capture.js');
  }
  const baseHrefRegex = new RegExp(
    `<base\\s+href="${expectedScope.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\s*/?>`,
    'i',
  );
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

// Ensure no E2E test fixtures leak into production dist
for (const forbidden of ['e2e-test-app.html', 'e2e-test-registry.json']) {
  if (existsSync(resolve(distDir, forbidden))) {
    errors.push(`Test fixture must not be published in production dist: ${forbidden}`);
  }
}

if (registryIndexPath) {
  try {
    const idx = JSON.parse(readFileSync(registryIndexPath, 'utf8'));
    if (idx.schemaVersion !== 2 || !Array.isArray(idx.products) || idx.products.length === 0) {
      errors.push('registry/index.json must have schemaVersion 2 and non-empty products array');
    } else {
      const seenProductIds = new Set();
      for (const rel of idx.products) {
        const prodFile = resolve(distDir, 'registry', rel);
        if (!existsSync(prodFile)) {
          errors.push(`Missing product manifest referenced in index.json: registry/${rel}`);
          continue;
        }
        try {
          const prod = JSON.parse(readFileSync(prodFile, 'utf8'));
          if (!prod.id || seenProductIds.has(prod.id)) {
            errors.push(`Invalid or duplicate product id in ${rel}: ${prod.id}`);
          } else {
            seenProductIds.add(prod.id);
          }
          if (!prod.baseUrl || !prod.baseUrl.startsWith('https://')) {
            errors.push(`Product "${prod.id}" baseUrl must be HTTPS: ${prod.baseUrl}`);
          }
          for (const field of ['icon', 'cover']) {
            if (prod[field]) {
              const assetRel = prod[field].replace(/^\//, '');
              if (!existsSync(resolve(distDir, assetRel))) {
                errors.push(`Asset missing for "${prod.id}" (${field}): ${prod[field]}`);
              }
            }
          }
          const seenTools = new Set();
          for (const group of prod.groups ?? []) {
            for (const tool of group.tools ?? []) {
              if (!tool.id || seenTools.has(tool.id)) {
                errors.push(`Invalid or duplicate tool id in "${prod.id}": ${tool.id}`);
              }
              seenTools.add(tool.id);
            }
          }
        } catch (err) {
          errors.push(`Invalid JSON in registry/${rel}: ${err.message}`);
        }
      }
    }
  } catch (err) {
    errors.push(`Invalid JSON in registry/index.json: ${err.message}`);
  }
}

if (!swPath || !ngswJsonPath || !capturePath) {
  // Already recorded
}

if (errors.length > 0) {
  console.error('[orbit] PWA & Registry dist verification FAILED:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log(`[orbit] PWA & Modular Registry dist verification PASSED for scope "${expectedScope}" (${distDir})`);
