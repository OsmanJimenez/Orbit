# Cómo agregar un producto o herramienta a Orbit (Catálogo Modular v2)

Orbit utiliza un catálogo modular en `public/registry/` compuesto por un índice ligero (`index.json`), esquemas JSON (`schemas/`) y un manifiesto independiente por producto (`products/<id>.json`).

## 1. Agregar un nuevo producto

1. Crea los recursos locales en `public/assets/apps/<id>/` (`icon.svg` y `cover.svg` en relación 16:9).
2. Crea `public/registry/products/<id>.json` siguiendo `public/registry/schemas/product.schema.json`:

```json
{
  "$schema": "../schemas/product.schema.json",
  "schemaVersion": 1,
  "id": "mi-producto",
  "name": "Mi Producto",
  "tagline": "Resumen breve en una línea",
  "description": "Descripción ampliada para la ficha dinámica del producto.",
  "baseUrl": "https://mi-producto.osmanjimenez.dev/",
  "repositoryUrl": "https://github.com/OsmanJimenez/MiProducto",
  "category": "utilities",
  "icon": "assets/apps/mi-producto/icon.svg",
  "cover": "assets/apps/mi-producto/cover.svg",
  "accentColor": "#2563EB",
  "compatibility": "compatible",
  "launch": {
    "type": "iframe",
    "instancePolicy": "per-product",
    "securityProfile": "standard-tool"
  },
  "keywords": ["palabra", "sinonimo"],
  "capabilities": ["Capacidad principal"],
  "groups": [
    {
      "id": "grupo-1",
      "name": "Herramientas principales",
      "tools": [
        {
          "id": "mi-herramienta",
          "name": "Mi herramienta",
          "description": "Qué hace esta herramienta.",
          "route": "#/mi-herramienta",
          "executable": true,
          "keywords": ["buscar", "accion"]
        }
      ]
    }
  ]
}
```

3. Registra `"products/mi-producto.json"` en `public/registry/index.json`.

## 2. Políticas de instancia y perfiles de seguridad

- **`instancePolicy`**:
  - `per-product` (por defecto seguro): una sola instancia del producto. Obligatoria para apps con IndexedDB local compartido (`Trazena`, `Markora`).
  - `per-tool`: permite abrir herramientas individuales del mismo producto en pestañas independientes. Solo habilitar tras verificar que la app no tiene conflictos de estado compartido (`Fluxen`, `Ritvena`).
- **`securityProfile`** (perfiles estáticos compatibles con Angular `NG0910`):
  - `standard-tool`, `media-studio`, `interactive-app`, `spatial-explorer`, `restricted`.

## 3. Agregar una herramienta a un producto existente

1. Verifica que la ruta exista realmente en el código fuente del producto (`#/ruta`, `?path=...` o ruta relativa).
2. Añade la entrada en `groups[].tools[]` dentro de `public/registry/products/<id>.json`.
   - Si tiene ruta verificada directa, usa `"executable": true` + `"route"`.
   - Si es una capacidad informativa sin ruta propia (ej. `Markora`), usa `"executable": false`.
3. Ejecuta `npm run verify` para validar esquemas, rutas, iconos y relevancia en Fuse.js.
