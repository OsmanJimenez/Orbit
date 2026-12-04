# Resultados de verificación y aceptación

## 1. Pruebas automatizadas ejecutadas

| Suite | Herramienta | Resultado | Cobertura verificada |
|---|---|---|---|
| TypeScript estricto | `tsc --noEmit` (`tsconfig.app.json` + `tsconfig.spec.json`) | **Aprobado (0 errores)** | Tipado estricto de servicios, componentes standalone, registro y pruebas |
| Pruebas unitarias | Vitest `4.1.12` (6 archivos, 23 pruebas) | **23/23 aprobadas** | Validación de URLs/orígenes, esquema `public/registry/apps.json`, buscador Fuse.js (9 consultas de capacidad + errores tipográficos + sin acentos), migración LocalStorage, protocolo `orbit.bridge.v1`, motor `WorkspaceService` |
| Build de producción + PWA | Angular `22.2.4` + `verify-pwa-dist.mjs` | **Aprobado** (`127.81 kB` transfer inicial) | `<base href="/">`, `manifest.webmanifest`, `scope: "/"`, `start_url: "/"`, iconos normales y `maskable`, `ngsw-worker.js`, `ngsw.json`, `pwa-capture.js`, activos del catálogo |
| Pruebas E2E reales | Playwright `1.58.2` (Chromium headless contra `dist/orbit/browser`) | **2/2 aprobadas** | Preservación real de instancias de `<iframe>` al ir a Inicio, abrir 3 apps simultáneas, cambiar de pestaña, alternar modo inmersivo y cerrar pestañas; protección contra cierre en estado `APP_BUSY`; catálogo real, búsqueda por capacidades y diagnóstico PWA (`HTTP 200`) |

## 2. Evidencia visual capturada

- Escritorio oscuro (`1440×900`): `docs/quality/evidence-desktop-dark.png`
- Escritorio claro (`1440×900`): `docs/quality/evidence-desktop-light.png`
- Tablet (`768×1024`): `docs/quality/evidence-tablet-home.png`
- Móvil (`390×844`): `docs/quality/evidence-mobile-home.png`

## 3. Infraestructura y despliegue

- **DNS Cloudflare (`osmanjimenez.dev`)**: Verificado mediante Cloudflare API — registro `CNAME orbit.osmanjimenez.dev -> osmanjimenez.github.io` activo con `proxied: false` (DNS only).
- **GitHub Actions**: Workflow `.github/workflows/deploy-pages.yml` configurado para compilar, validar y publicar `dist/orbit/browser` en GitHub Pages.
- **Validación física en dispositivos (pendiente de prueba manual tras publicación HTTPS)**:
  - Android Chrome (instalación real de WebAPK en `https://orbit.osmanjimenez.dev`).
  - Windows Edge / Chrome (instalación standalone de escritorio).
  - iOS Safari / macOS Safari (añadir a pantalla de inicio y áreas seguras).
