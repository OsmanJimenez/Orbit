# Orbit

> **All your tools. One orbit.** — Suite personal de aplicaciones web y espacio de trabajo multipestaña instalable como PWA.

[![Live App](https://img.shields.io/badge/Live-orbit.osmanjimenez.dev-6366F1?logo=googlechrome&logoColor=white)](https://orbit.osmanjimenez.dev/)
[![Angular](https://img.shields.io/badge/Angular-22-dd0031?logo=angular)](https://angular.dev/)
[![Design System](https://img.shields.io/badge/Design%20System-Atralume-8B5CF6)](https://atralume.osmanjimenez.dev/)
[![PWA](https://img.shields.io/badge/PWA-Installable-5A0FC8?logo=pwa&logoColor=white)](ngsw-config.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](#licencia-y-autor)

**Orbit** unifica todo un ecosistema de aplicaciones independientes en un único contenedor web estático y multipestaña. Permite descubrir herramientas mediante búsqueda difusa, abrir múltiples aplicaciones en paralelo sin perder su estado y trabajar desde escritorio, tablet o móvil como una PWA nativa.

---

## Tabla de contenidos

- [Ecosistema integrado](#ecosistema-integrado)
- [Características principales](#características-principales)
- [Stack tecnológico](#stack-tecnológico)
- [Inicio rápido](#inicio-rápido)
- [Scripts disponibles](#scripts-disponibles)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Despliegue](#despliegue)
- [Documentación](#documentación)
- [Licencia y autor](#licencia-y-autor)

---

## Ecosistema integrado

Orbit orquesta productos independientes registrados de forma declarativa en `public/registry/`:

| Producto | Categoría | Descripción |
| --- | --- | --- |
| **Aivora** | Desarrollo | Catálogo de Agent Skills, arquetipos, reglas y Prompt Composer |
| **Atralume** | Desarrollo | Documentación viva Storybook del sistema de diseño Angular |
| **Fluxen** | Utilidades | Suite local de 18+ herramientas para PDF, imágenes, Office, audio/vídeo y ZIP |
| **FusaTour 2.0** | Exploración | Guía turística interactiva y recorridos panorámicos 360° de Fusagasugá |
| **Markora** | Productividad | Workspace Markdown local-first con CodeMirror 6 y Mermaid |
| **Ritvena** | Multimedia | Estudio local de edición y automatización de vídeo y audio con WebCodecs |
| **Trazena** | Productividad | Base de conocimiento jerárquica local-first con TipTap y sincronización cloud |

---

## Características principales

- **Catálogo declarativo alimentado por JSON (`public/registry/`):** añadir una nueva aplicación o herramienta profunda se realiza únicamente editando archivos JSON validados por JSON Schema (`registry.schema.json` y `product.schema.json`), sin tocar el motor de pestañas ni crear rutas Angular.
- **Buscador global difuso (`Fuse.js`) + Paleta de comandos (`Ctrl+K`):** busca por nombre, sinónimos, palabras clave o intenciones de tarea (por ejemplo, *"Unir PDF"* → Fluxen o *"Cortar vídeo"* → Ritvena).
- **Workspace multipestaña con preservación real de instancias:** los iframes se mantienen montados en `WorkspaceStageComponent` con `instanceId` estable; cambiar de pestaña, volver al inicio, activar modo inmersivo o alternar el tema nunca destruye ni recarga sesiones activas.
- **Políticas de instancia por producto:** soporta modo `per-tool` (sesiones paralelas independientes) y `per-product` (instancia única para proteger bases locales IndexedDB).
- **Experiencia responsive + modo inmersivo:** barra superior compacta (44 px) en escritorio, navegación inferior con soporte de *safe areas* y selector de sesiones por tarjetas en móvil.
- **PWA instalable y diagnóstico transparente:** captura temprana de `beforeinstallprompt` (`public/pwa-capture.js`), actualizaciones controladas del Service Worker que nunca recargan sesiones abiertas sin confirmación y panel de diagnóstico exportable en JSON.
- **Protocolo `Orbit App Bridge` (`orbit.bridge.v1`):** integración progresiva opcional sobre `postMessage` con validación estricta de `event.origin`, `event.source` y esquema.

---

## Stack tecnológico

| Capa | Tecnologías |
| --- | --- |
| **Framework & UI** | Angular 22, TypeScript 6, `@osmanjimenez/atralume`, Taiga UI 5 |
| **Búsqueda & Registro** | Fuse.js 7, JSON Schema (`public/registry/schemas/`) |
| **Offline & PWA** | Angular Service Worker (`ngsw-config.json`), Web App Manifest |
| **Testing & Verificación** | Vitest, Playwright (E2E), verificador automatizado de artefactos PWA (`verify:dist`) |

---

## Inicio rápido

```bash
git clone https://github.com/OsmanJimenez/Orbit.git
cd Orbit
npm install
npm start
```

Abre **[http://localhost:4350](http://localhost:4350)** en tu navegador.

---

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm start` | Servidor de desarrollo en `http://localhost:4350` |
| `npm run typecheck` | Verificación estricta de TypeScript |
| `npm test` | Pruebas unitarias con Vitest |
| `npm run build` | Estampa información de build y compila para producción (`--base-href=/`) |
| `npm run verify:dist` | Audita el artefacto final PWA en `dist/` |
| `npm run verify` | Puerta completa de calidad (`typecheck` + `test` + `build` + `verify:dist`) |
| `npm run test:e2e` | Pruebas End-to-End con Playwright contra el build de producción |

---

## Estructura del proyecto

```text
Orbit/
├── public/
│   ├── registry/           # index.json, products/*.json y JSON Schemas
│   ├── assets/             # Iconos, portadas SVG y marca de Orbit
│   ├── pwa-capture.js      # Captura temprana de beforeinstallprompt
│   └── CNAME               # Dominio propio (orbit.osmanjimenez.dev)
├── src/                    # Contenedor Angular 22, WorkspaceStage, buscador y bridge
├── scripts/                # Estampado de build y verificación PWA
├── e2e/                    # Pruebas E2E con Playwright
└── docs/                   # Documentación de arquitectura y protocolos
```

---

## Despliegue

- **Dominio de producción:** [https://orbit.osmanjimenez.dev/](https://orbit.osmanjimenez.dev/)
- **Hosting:** GitHub Pages mediante `.github/workflows/deploy-pages.yml` (**USD 0/mes**).
- **DNS:** Cloudflare (`CNAME orbit -> osmanjimenez.github.io`).

---

## Documentación

Consulta la documentación técnica completa en [`docs/architecture/overview.md`](docs/architecture/overview.md).

---

## Licencia y autor

Distribuido bajo licencia **MIT**.

**Osman Armando Jiménez Cortés**  
[Portafolio](https://osmanjimenez.com/) · [GitHub](https://github.com/OsmanJimenez)
