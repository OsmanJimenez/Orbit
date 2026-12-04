# Evaluación tecnológica — Orbit Fase 2

Evaluación basada en documentación oficial actual (2025–2026) y pruebas reales sobre el ecosistema de Orbit.

## 1. Estabilización P0: Angular `NG0910`, `NG0913` y advertencias de plataforma

| Hallazgo | Causa raíz | Solución aplicada |
|---|---|---|
| **`NG0910`** (*Unsafe bindings on an iframe element*) | Enlazar dinámicamente `[attr.sandbox]` o `[attr.allow]` en una plantilla Angular incumple la política de seguridad del compilador porque el navegador no permite mutar `sandbox` tras crear el iframe. | `ApplicationFrameComponent` declara perfiles estáticos explícitos mediante `@switch (securityProfile())` (`standard-tool`, `media-studio`, `interactive-app`, `spatial-explorer`, `restricted`) con atributos `sandbox`, `allow` y `referrerpolicy` estáticos y `SafeResourceUrl` memoizada por `launchUrl`. |
| **Estado de carga bloqueante** | Una capa opaca sobre el iframe ocultaba aplicaciones cross-origin si `load` se demoraba o era ambiguo. | Reemplazada por una barra superior no bloqueante (`load-strip`) con temporizador de 6.5 s y acciones de *Ocultar*, *Reintentar*, *Abrir externamente* y *Cerrar*. |
| **`NG0913`** (*LCP image with `loading="lazy"`*) | Todas las portadas tenían `loading="lazy"`. | Las 3 primeras tarjetas visibles (`$index < 3`) reciben `[priority]="true"` (`loading="eager"` + `fetchpriority="high"`), manteniendo `loading="lazy"` en el resto. |
| **`beforeinstallpromptevent.preventDefault()`** | Mensaje informativo normal de Chromium cuando una PWA captura el evento para mostrar su propio botón *Instalar*. | Se consume exclusivamente ante interacción explícita del usuario en el botón *Instalar* o en *Configuración*. |

---

## 2. Evaluación de gestores de workspace y motores de ejecución

| Tecnología | Ventajas verificadas | Riesgos / Limitaciones en Orbit | Decisión |
|---|---|---|---|
| **`<iframe>` nativo + `domOrderedTabs`** | Aislamiento completo de origen, cero cambios en los 7 productos, compatible con GitHub Pages, preservación real de instancias incluso al reordenar pestañas (orden lógico separado del orden físico DOM). | Storage Partitioning entre `orbit.osmanjimenez.dev` y `osmanjimenez.github.io`. | **Mantener como motor principal.** |
| **Dockview (`dockview-angular`)** | `renderer: 'always'` conserva nodos al cambiar de pestaña; soporta grupos y splits. | Re-parenting entre grupos puede recargar iframes sin `moveBefore()`; añade complejidad de layout y peso innecesario para móvil/tablet donde el espacio es crítico y la pantalla dividida está fuera de alcance. | **Descartar en Fase 2.** El gestor actual sobre Angular Signals + `domOrderedTabs` resuelve 100% de los casos de uso con ~0 KB extra. |
| **Wujie** | Combina Shadow DOM + iframe sandbox y ofrece Keep-Alive. | Requiere fetch CORS de HTML/assets, presenta fricción con Angular moderno/Service Workers propios de cada app y complejidad alta para mantener compatibilidad con WebCodecs (`Ritvena`) y CodeMirror (`Markora`). | **Descartar para producción** (no aporta ventaja neta sobre `<iframe>` nativo en GitHub Pages). |
| **Native Federation** | Estándar ESM + import maps para Angular. | Acopla el ciclo de vida y dependencias compartidas (`@angular/core`, `@osmanjimenez/atralume`) entre repositorios; ejecuta código remoto en el contexto del host (mayor superficie XSS y pérdida de aislamiento); exige modificar cada producto. | **Descartar.** Viola la independencia arquitectónica de los productos. |
| **MicroApp / qiankun / single-spa** | Patrones consolidados de microfrontends corporativos. | Exigen adaptar cada app hija (entry points/lifecycles) y rompen aislamiento real de seguridad. | **Descartar.** |
| **Penpal (`v8+`) vs `postMessage` nativo** | Penpal (~4 KB gzip, 0 deps) ofrece RPC tipado con Promises y handshake automático. | Hoy Orbit ya cuenta con un contrato mínimo y auditado (`orbit.bridge.v1`, 0 KB extra) suficiente para estado (`APP_READY`, `APP_BUSY`, `APP_DIRTY`, `HOST_THEME_CHANGED`). | **Aplazar Penpal** hasta que al menos 2 productos adopten RPC bidireccional (ej. `navigateTo()`/`canClose()`). |

---

## 3. APIs modernas del navegador y `GoogleChrome/modern-web-guidance`

| Capacidad | Estado de soporte (2026) | Decisión en Orbit |
|---|---|---|
| **`Element.moveBefore()`** | Chrome/Edge 133+, Firefox 144+; Safari aún incompleto (no es Baseline universal). | En lugar de depender de `moveBefore()` para reordenar iframes, Orbit separa el **orden lógico** (`tabs()`) del **orden físico inmutable** (`domOrderedTabs()`), logrando preservación de estado en **100% de los navegadores**, incluido Safari. |
| **Web App Scope Extensions** | Solo Chromium desktop / ChromeOS; sin soporte móvil ni Safari/Firefox. | No adoptar como requisito; no sustituye pestañas internas ni unifica almacenamiento particionado. |
| **Web Install API (`navigator.install()`)** | Disponible en Chromium desktop moderno; sin soporte Safari/Firefox. | Mantener como mejora progresiva futura sin reemplazar `beforeinstallprompt` + guía manual por plataforma. |
| **Tabbed Application Mode (`display: "tabbed"`)** | Estable en ChromeOS; experimental/limitado en escritorio; sin soporte móvil/Safari/Firefox. | Mantener `display: "standalone"` + motor multipestaña propio de Orbit. |
| **`GoogleChrome/modern-web-guidance`** | Repositorio oficial de Google Chrome (licencia Apache-2.0, sin telemetría de código privado). | **Recomendada** como referencia oficial para auditorías de compatibilidad, viewport y rendimiento; sus principios (carga prioritaria LCP, preservación de estado DOM, `dvh`, áreas seguras) ya están aplicados en Orbit. |

---

## 4. Manifiestos distribuidos (`/orbit.json`)

Evaluados como evolución futura (Fase 3): el enfoque más resiliente para hosting estático gratuito es un **consolidado en tiempo de build mediante GitHub Actions** que descargue y valide los `/orbit.json` autorizados antes de publicar, evitando fallos CORS o latencia en tiempo de ejecución. En Fase 2 se consolidan los manifiestos modulares versionados dentro de `public/registry/products/*.json` sin obligar a modificar los 7 repositorios externos.
