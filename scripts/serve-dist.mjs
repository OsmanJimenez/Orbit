import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';

const port = Number(process.argv[2] || 4351);
const allowE2eFixtures = process.argv.includes('--e2e');
const root = resolve(process.cwd(), 'dist/orbit/browser');
const fixturesRoot = resolve(process.cwd(), 'e2e/fixtures');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const server = createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (allowE2eFixtures && urlPath.startsWith('/e2e-fixtures/')) {
    const rel = urlPath.replace(/^\/e2e-fixtures\//, '');
    if (!rel.includes('..')) {
      const fixtureFile = join(fixturesRoot, rel);
      if (existsSync(fixtureFile) && !statSync(fixtureFile).isDirectory()) {
        const ext = extname(fixtureFile);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        createReadStream(fixtureFile).pipe(res);
        return;
      }
    }
  }

  let filePath = join(root, urlPath === '/' ? 'index.html' : urlPath);

  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = join(root, 'index.html');
  }

  const ext = extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  createReadStream(filePath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(
    `[orbit] Serving ${root} at http://127.0.0.1:${port}${allowE2eFixtures ? ' (+e2e fixtures)' : ''}`,
  );
});
