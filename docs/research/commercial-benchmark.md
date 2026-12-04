# Investigación de productos comerciales y open source

## 1. Matriz de productos comerciales

| Producto | Problema resuelto | Patrón de interacción | Valor para Orbit | Complejidad | Adaptación móvil | Decisión |
|---|---|---|---|---|---|---|
| **Steam / Epic Games** | Identidad visual de biblioteca | Portadas horizontales con arte propio y estado de ejecución | Alto: evita el aspecto de launcher genérico de iconos | Baja | Cuadrícula adaptable a 1 columna | **Adoptar** portadas horizontales 16:9 e indicador de sesión abierta; **descartar** métricas comerciales, reseñas y tienda. |
| **Adobe Creative Cloud** | Cohesión entre herramientas independientes | Suite unificada con identidad individual por producto | Alto: coherencia del ecosistema sin acoplar apps | Baja | Tarjetas limpias con acción directa | **Adoptar** identidad de suite + acento por app; **descartar** suscripciones y gestores de instalación nativos. |
| **Setapp** | Descubrimiento por necesidad | Búsqueda por tarea/capacidad ("unir PDF", "cortar vídeo") | Crítico: resuelve recordar qué app hace qué | Baja | Búsqueda prominente arriba | **Adoptar** indexación de capacidades y acciones; **descartar** curación comercial. |
| **Rambox / Shift / Wavebox** | Multitarea web en un solo lugar | Contenedor multipestaña con sesiones persistentes en memoria | Crítico: corazón de Orbit | Media | Selector tipo pestañas de navegador | **Adoptar** preservación de instancias en memoria; **descartar** Electron/desktop wrappers y barras laterales permanentes. |
| **Vivaldi / ONLYOFFICE** | Continuidad de trabajo | Barra de pestañas compacta + restauración de sesión anterior | Alto: productividad sin fricción | Baja | Selector móvil por tarjetas | **Adoptar** barra compacta de 44px y restauración explícita; **descartar** pantalla dividida y múltiples workspaces en v1. |
| **Raycast** | Navegación ultrarrápida por teclado | Paleta de comandos `Ctrl+K` con acciones y apps | Alto en escritorio | Baja | Búsqueda táctil equivalente | **Adoptar** paleta `Ctrl+K` local; **descartar** extensiones ejecutables arbitrarias. |
| **Zoho One / M365 / Google Workspace** | Acceso transversal | Punto de partida central con favoritos y recientes | Medio | Baja | Tiras horizontales compactas | **Adoptar** favoritos/recientes solo cuando existan datos; **descartar** barras globales pesadas sobre las apps. |

## 2. Evaluación de librerías open source

| Candidato | Licencia | Tamaño (min+gzip) | Decisión | Justificación |
|---|---|---|---|---|
| **@osmanjimenez/atralume** (`0.2.5`) | MIT | Integrado con Angular 22 + Taiga UI 5 | **Adoptar** | Sistema de diseño oficial del ecosistema; provee botones, iconos estructurados, tokens y temas. |
| **Fuse.js** (`7.1.x`) | Apache-2.0 | ~4.5 KB, 0 dependencias | **Adoptar** | Excelente tolerancia a errores tipográficos y ponderación de campos para catálogos de 5 a 50+ apps. Combinado con normalización NFD de acentos en español. |
| **MiniSearch / FlexSearch** | MIT / Apache-2.0 | ~5.5–6 KB | Descartar en v1 | Optimizados para decenas de miles de documentos; innecesarios frente a Fuse.js para un registro de aplicaciones. |
| **Zod / Ajv** | MIT | 14–40 KB | Descartar en v1 | Un validador TypeScript estricto dedicado (`app-registry.validator.ts`) pesa <2 KB, produce mensajes en español exactos y evita dependencias innecesarias. |
| **Dexie.js** | Apache-2.0 | ~22 KB | Descartar en v1 | LocalStorage versionado (`orbit.state.v1`) cubre completamente preferencias, favoritos, recientes y última sesión sin sobreingeniería. |
| **Vitest + Playwright** | MIT / Apache-2.0 | Solo devDependencies | **Adoptar** | Estándar real del ecosistema (`Ritvena`, `Fluxen`, `Markora`) para pruebas unitarias y E2E reales de iframes. |
| **Dashy / Homer / Homepage / WebCatalog** | Varias | Referencia | Solo referencia | Útiles como referencia de registro declarativo JSON, pero orientados a paneles de enlaces o contenedores Electron. |
