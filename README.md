# Orbit

**All your tools. One orbit.**

Orbit es una suite personal de aplicaciones web y un espacio de trabajo multipestaña instalable como PWA. Permite descubrir, organizar, abrir y mantener múltiples aplicaciones independientes en ejecución simultánea desde un único contenedor estático construido con Angular 22 y el sistema de diseño Atralume.

## Características principales

- **Catálogo editorial alimentado por JSON (`public/registry/apps.json`)**: incorporar una nueva aplicación no requiere crear componentes Angular, rutas ni tocar el motor de pestañas.
- **Buscador global tolerante a errores (`Fuse.js`) + Paleta de comandos (`Ctrl+K`)**: busca por nombre, sinónimos, palabras clave y capacidades (ej. *"Unir PDF"* → Fluxen, *"Cortar vídeo"* → Ritvena).
- **Workspace multipestaña con preservación real de instancias**: los iframes permanecen montados en `WorkspaceStageComponent` con `instanceId` estable; regresar al inicio, abrir otras aplicaciones, cambiar de pestaña, activar modo inmersivo o cambiar el tema no destruye ni recarga las aplicaciones abiertas.
- **Experiencia adaptada a escritorio, tablet y móvil**: barra compacta superior de 44px en escritorio, barra inferior única con áreas seguras y selector de sesiones por tarjetas en móvil, además de modo inmersivo con salida accesible.
- **PWA instalable y diagnóstico transparente**: manifest en raíz (`/`), captura temprana de `beforeinstallprompt` (`public/pwa-capture.js`), Service Worker del contenedor (`ngsw-config.json`), actualizaciones controladas que nunca recargan sesiones abiertas sin confirmación y panel de diagnóstico exportable en JSON.
- **Integración opcional `Orbit App Bridge` (`orbit.bridge.v1`)**: contrato progresivo sobre `postMessage` con validación estricta de `event.origin`, `event.source` y esquema.

## Desarrollo local

```bash
npm install
npm start          # http://localhost:4350
npm run verify     # typecheck + vitest + build producción + verificación PWA dist
npm run test:e2e   # pruebas E2E con Playwright contra el build de producción
```

## Despliegue

- **Dominio de producción**: `https://orbit.osmanjimenez.dev`
- **Hosting**: GitHub Pages mediante `.github/workflows/deploy-pages.yml`
- **DNS**: Cloudflare (`CNAME orbit -> osmanjimenez.github.io`)

Consulta la documentación técnica completa en [`docs/`](docs/architecture/overview.md).
