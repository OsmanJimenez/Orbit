# Despliegue, DNS y diagnóstico PWA

## 1. Despliegue en GitHub Pages

Orbit se compila con `--base-href=/` para ejecutarse en la raíz del dominio personalizado `https://orbit.osmanjimenez.dev/`.

El flujo `.github/workflows/deploy-pages.yml` ejecuta automáticamente en cada push a `main`:

1. `npm ci`
2. `npm run typecheck`
3. `npm run test`
4. `npm run build` (estampa versión/commit y compila Angular + Service Worker)
5. `npm run verify:dist` (verifica `index.html`, `manifest.webmanifest`, `scope: "/"`, iconos, `ngsw-worker.js`, `pwa-capture.js` y `registry/apps.json`)
6. Publicación en GitHub Pages mediante `actions/deploy-pages@v4`.

### Configuración requerida en GitHub

En **Settings → Pages** del repositorio `OsmanJimenez/Orbit`:

1. **Source**: `GitHub Actions`.
2. **Custom domain**: `orbit.osmanjimenez.dev` (respaldado además por `public/CNAME`).
3. Activar **Enforce HTTPS** una vez emitido el certificado TLS.

## 2. Configuración DNS en Cloudflare

| Campo | Valor |
|---|---|
| Tipo | `CNAME` |
| Nombre | `orbit` |
| Destino | `osmanjimenez.github.io` |
| Proxy inicial | **DNS only** (nube gris) |

Mantener inicialmente en **DNS only** permite que GitHub Pages valide el dominio y emita el certificado TLS sin interferencias. Si posteriormente se evalúa activar el proxy de Cloudflare, debe verificarse que no inyecte cabeceras que rompan el Service Worker o los iframes embebidos.

## 3. Diagnóstico PWA y resolución de problemas

Desde **Configuración → Diagnóstico PWA y compilación** se puede inspeccionar y exportar en JSON:

- URL actual, `baseURI` y manifest declarado/alcanzable.
- `id`, `start_url`, `scope`, `display` y conteo de iconos normales y `maskable`.
- Estado del Service Worker, controlador activo y registros.
- Captura temprana de `beforeinstallprompt` (vía `public/pwa-capture.js`) y estado `standalone`.
- Versión y commit exactos de compilación.

**Nota sobre pruebas en desarrollo (`ng serve`)**: Angular deshabilita el Service Worker en modo desarrollo. Para validar instalabilidad, caché offline y Service Worker localmente, ejecuta `npm run build` y sirve `dist/orbit/browser` con `node scripts/serve-dist.mjs 4351`.
