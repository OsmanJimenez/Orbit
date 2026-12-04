# Arquitectura técnica de Orbit

## 1. Principios de diseño

- **Frontend 100% estático**: Angular 22.2.4 standalone, TypeScript estricto, Angular Signals y `@osmanjimenez/atralume@^0.2.5`. Sin backend propio, sin base de datos remota, sin autenticación en Orbit y sin servicios de pago.
- **Preservación real de instancias (`WorkspaceStageComponent`)**: El catálogo (`CatalogViewComponent`) y el escenario de aplicaciones (`WorkspaceStageComponent`) permanecen montados simultáneamente en `AppComponent`. Alternar entre inicio y workspace, abrir nuevas aplicaciones, cambiar de pestaña, activar modo inmersivo o cambiar el tema visual solo alterna visibilidad/capas CSS y nunca destruye ni recrea el DOM de los `<iframe>`.
- **Tracking estable**: Cada pestaña recibe un `instanceId` único al abrirse (`@for (tab of workspace.tabs(); track tab.instanceId)`). El `instanceId` solo cambia cuando el usuario solicita explícitamente **Recargar instancia** (previa confirmación).
- **Fuente única de verdad**: `public/registry/apps.json` define todo el catálogo, validado en tiempo de ejecución por `validateRegistryDocument()`.

## 2. Estados reales del Workspace

Orbit distingue explícitamente entre estados verificables y no verificables:

- `initializing`: el iframe acaba de montarse y aún no dispara `load`.
- `active` / `mounted` / `background`: el evento `load` se disparó, pero **no** se afirma que la aplicación esté internamente lista sin confirmación del bridge.
- `ready`, `busy`, `dirty`: confirmados explícitamente por la aplicación mediante `orbit.bridge.v1`.
- `error`: fallo conocido o reportado.

Si una aplicación informa `busy` o `dirty`, cerrar su pestaña solicita confirmación explícita al usuario para prevenir pérdida de trabajo.

## 3. Seguridad y aislamiento

- **CSP estricta** en `src/index.html` con `frame-src` restringido a orígenes autorizados (`https://osmanjimenez.github.io`, `https://*.osmanjimenez.dev`, y `localhost`/`127.0.0.1` en entorno local).
- **Validación previa a `DomSanitizer`**: `ApplicationFrameComponent` jamás llama `bypassSecurityTrustResourceUrl` sobre valores sin validar por `validateAppUrl()`.
- **Permisos mínimos por aplicación**: cada entrada del registro declara sus propios tokens `sandbox` y `allow`.
- **Storage Partitioning**: las aplicaciones hospedadas en `osmanjimenez.github.io` y ejecutadas embebidas dentro de `https://orbit.osmanjimenez.dev` reciben un bucket de almacenamiento particionado por el navegador (`(orbit.osmanjimenez.dev, osmanjimenez.github.io)`), independiente de cuando se abren directamente en otra pestaña.
- **Frontera de origen en GitHub Pages**: las aplicaciones bajo `https://osmanjimenez.github.io/<Repo>/` comparten origen entre sí; los subdirectorios no son fronteras de seguridad independientes.

## 4. Registro de decisiones arquitectónicas (ADRs)

1. **ADR-01 — Angular 22 + Signals + Atralume sin NgRx**: mantiene coherencia total con Ritvena, Fluxen, Trazena y Markora, minimizando el bundle.
2. **ADR-02 — Dominio raíz dedicado (`orbit.osmanjimenez.dev`) con `--base-href=/`**: evita el problema documentado en Chromium (`#572287931`) donde múltiples PWAs en `osmanjimenez.github.io/<Repo>/` suprimen la generación de WebAPK en Android.
3. **ADR-03 — LocalStorage versionado (`orbit.state.v1`) en lugar de IndexedDB**: suficiente para preferencias, favoritos, recientes y última sesión, con migración no destructiva.
4. **ADR-04 — Portadas SVG locales**: nitidez total en cualquier DPI, <4 KB por portada, funcionamiento 100% offline y cero dependencias externas en ejecución.
