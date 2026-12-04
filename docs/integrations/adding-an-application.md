# Cómo agregar una aplicación a Orbit

Incorporar una nueva aplicación no requiere modificar código Angular, rutas ni el motor de pestañas.

## 1. Preparar recursos gráficos locales

Crea una carpeta en `public/assets/apps/<id>/` con:

- `icon.svg` (48×48 recomendado).
- `cover.svg` o `cover.webp` (relación 16:9, ej. 640×360).

## 2. Registrar la aplicación en `public/registry/apps.json`

Añade un objeto al arreglo `applications`:

```json
{
  "id": "mi-app",
  "name": "Mi App",
  "tagline": "Resumen breve en una línea",
  "description": "Descripción ampliada para el panel de detalles.",
  "url": "https://mi-app.osmanjimenez.dev/",
  "repositoryUrl": "https://github.com/OsmanJimenez/MiApp",
  "category": "utilities",
  "icon": "assets/apps/mi-app/icon.svg",
  "cover": "assets/apps/mi-app/cover.svg",
  "accentColor": "#2563EB",
  "launchMode": "embedded",
  "compatibility": "compatible",
  "compatibilityNote": "Nota breve verificada sobre compatibilidad.",
  "iframePermissions": {
    "allow": ["clipboard-write"],
    "sandbox": ["allow-scripts", "allow-same-origin", "allow-forms", "allow-downloads"]
  },
  "keywords": ["palabra", "sinonimo"],
  "capabilities": ["Capacidad principal 1"],
  "actions": [
    {
      "id": "accion-1",
      "name": "Nombre visible de la acción",
      "keywords": ["buscar", "accion"]
    }
  ]
}
```

> Si la aplicación usa un nuevo origen fuera de `osmanjimenez.github.io` o `*.osmanjimenez.dev`, debe autorizarse explícitamente en `src/app/core/security/url-validator.ts` y en la directiva `frame-src` de `src/index.html`.

## 3. Validar antes de publicar

```bash
npm run verify
```

El pipeline valida el esquema JSON, las URLs autorizadas y que existan todos los iconos y portadas referenciados en el build final.

## 4. Integración opcional: Orbit App Bridge (`orbit.bridge.v1`)

Las aplicaciones que deseen informar estado en tiempo real a Orbit pueden enviar mensajes `postMessage` hacia `window.parent` con `targetOrigin = 'https://orbit.osmanjimenez.dev'`:

- Desde la app hacia Orbit: `APP_READY`, `APP_BUSY`, `APP_IDLE`, `APP_DIRTY`, `APP_ERROR`, `APP_ROUTE_CHANGED`, `APP_REQUEST_FOCUS`, `APP_CLOSE_RESPONSE`.
- Desde Orbit hacia la app: `HOST_INIT`, `HOST_THEME_CHANGED`, `HOST_VISIBILITY_CHANGED`, `HOST_CLOSE_REQUESTED`.

Formato del mensaje:

```json
{
  "protocol": "orbit.bridge.v1",
  "type": "APP_BUSY",
  "payload": { "reason": "Exportando vídeo" }
}
```

Nunca se transmiten credenciales ni tokens por este canal.
