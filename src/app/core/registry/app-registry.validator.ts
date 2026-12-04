import { validateAppUrl, validateExternalLink } from '../security/url-validator';
import {
  AppCategory,
  AppCompatibility,
  AppLaunchType,
  InstancePolicy,
  OrbitApp,
  ProductLaunchConfig,
  ProductTool,
  ProductToolGroup,
  ProductValidationResult,
  RegistryIndexDocument,
  RegistryValidationError,
  SecurityProfile,
} from './app-registry.models';

const VALID_CATEGORIES = new Set<AppCategory>([
  'productivity',
  'media',
  'utilities',
  'development',
  'exploration',
]);

const VALID_LAUNCH_TYPES = new Set<AppLaunchType>(['iframe', 'external']);
const VALID_POLICIES = new Set<InstancePolicy>(['per-product', 'per-tool', 'multiple']);
const VALID_PROFILES = new Set<SecurityProfile>([
  'standard-tool',
  'media-studio',
  'interactive-app',
  'spatial-explorer',
  'restricted',
]);

const VALID_COMPATIBILITY = new Set<AppCompatibility>([
  'compatible',
  'compatible_with_limitations',
  'requires_adjustments',
  'external_only',
  'pending_validation',
]);

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const ID_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;
const TOOL_ID_RE = /^[a-z0-9][a-z0-9-]{1,49}$/;
const MANIFEST_PATH_RE = /^[a-zA-Z0-9/_-]+\.json$/;

function asNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim());
}

export function resolveToolUrl(baseUrl: string, route?: string): string | null {
  if (!route) return baseUrl;
  const trimmed = route.trim();
  if (!trimmed) return baseUrl;
  // Never allow absolute URLs or protocol switches in tool routes
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith('//')) {
    return null;
  }
  try {
    const base = new URL(baseUrl);
    if (trimmed.startsWith('#')) {
      return `${base.origin}${base.pathname}${base.search}${trimmed}`;
    }
    if (trimmed.startsWith('?')) {
      return `${base.origin}${base.pathname}${trimmed}`;
    }
    const normalizedBase = base.href.endsWith('/') ? base.href : `${base.href}/`;
    const resolved = new URL(trimmed.replace(/^\/+/, ''), normalizedBase);
    if (resolved.origin !== base.origin) {
      return null;
    }
    return resolved.href;
  } catch {
    return null;
  }
}

export function validateRegistryIndex(raw: unknown): {
  readonly valid: boolean;
  readonly index?: RegistryIndexDocument;
  readonly errors: readonly RegistryValidationError[];
} {
  const errors: RegistryValidationError[] = [];
  if (!raw || typeof raw !== 'object') {
    return {
      valid: false,
      errors: [{ field: 'root', message: 'El índice del registro debe ser un objeto JSON válido.' }],
    };
  }

  const obj = raw as Record<string, unknown>;
  if (obj['schemaVersion'] !== 2) {
    errors.push({
      field: 'schemaVersion',
      message: `Versión de índice no soportada (${String(obj['schemaVersion'])}). Se esperaba 2.`,
    });
  }

  if (!Array.isArray(obj['products']) || obj['products'].length === 0) {
    errors.push({
      field: 'products',
      message: 'El índice debe contener un arreglo "products" no vacío.',
    });
    return { valid: false, errors };
  }

  const products: string[] = [];
  const seen = new Set<string>();
  for (const item of obj['products']) {
    if (typeof item !== 'string' || !MANIFEST_PATH_RE.test(item) || item.includes('..')) {
      errors.push({
        field: 'products',
        message: `Ruta de manifiesto inválida: "${String(item)}".`,
      });
      continue;
    }
    if (seen.has(item)) {
      errors.push({
        field: 'products',
        message: `Manifiesto duplicado en el índice: "${item}".`,
      });
      continue;
    }
    seen.add(item);
    products.push(item);
  }

  return {
    valid: errors.length === 0 && products.length > 0,
    index: products.length > 0 ? { schemaVersion: 2, products } : undefined,
    errors,
  };
}

function parseLaunchConfig(raw: unknown): ProductLaunchConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      type: 'iframe',
      instancePolicy: 'per-product',
      securityProfile: 'standard-tool',
    };
  }
  const rec = raw as Record<string, unknown>;
  const type: AppLaunchType = VALID_LAUNCH_TYPES.has(rec['type'] as AppLaunchType)
    ? (rec['type'] as AppLaunchType)
    : 'iframe';
  const instancePolicy: InstancePolicy = VALID_POLICIES.has(rec['instancePolicy'] as InstancePolicy)
    ? (rec['instancePolicy'] as InstancePolicy)
    : 'per-product';
  const securityProfile: SecurityProfile = VALID_PROFILES.has(
    rec['securityProfile'] as SecurityProfile,
  )
    ? (rec['securityProfile'] as SecurityProfile)
    : 'standard-tool';
  return { type, instancePolicy, securityProfile };
}

export function validateProductManifest(
  raw: unknown,
  options: { readonly allowLocal?: boolean; readonly source?: string } = {},
): ProductValidationResult {
  const errors: RegistryValidationError[] = [];
  const source = options.source;

  if (!raw || typeof raw !== 'object') {
    return {
      valid: false,
      errors: [{ source, field: 'root', message: 'El manifiesto de producto debe ser un objeto JSON.' }],
    };
  }

  const rec = raw as Record<string, unknown>;
  if (rec['schemaVersion'] !== 1) {
    errors.push({
      source,
      field: 'schemaVersion',
      message: `Versión de manifiesto no soportada (${String(rec['schemaVersion'])}).`,
    });
  }

  const id = asNonEmptyString(rec['id']);
  if (!id || !ID_RE.test(id)) {
    errors.push({
      source,
      appId: id ?? undefined,
      field: 'id',
      message: 'El id del producto debe ser alfanumérico en minúsculas con guiones (2-40 chars).',
    });
    return { valid: false, errors };
  }

  const name = asNonEmptyString(rec['name']);
  const description = asNonEmptyString(rec['description']);
  const tagline = asNonEmptyString(rec['tagline']) ?? description ?? '';
  const rawBaseUrl = asNonEmptyString(rec['baseUrl']) ?? asNonEmptyString(rec['url']);

  if (!name) {
    errors.push({ source, appId: id, field: 'name', message: 'Falta el nombre del producto.' });
  }
  if (!description) {
    errors.push({ source, appId: id, field: 'description', message: 'Falta la descripción.' });
  }
  if (!rawBaseUrl) {
    errors.push({ source, appId: id, field: 'baseUrl', message: 'Falta baseUrl del producto.' });
    return { valid: false, errors };
  }

  const urlResult = validateAppUrl(rawBaseUrl, { allowLocal: options.allowLocal });
  if (!urlResult.valid || !urlResult.normalizedUrl || !urlResult.origin) {
    errors.push({
      source,
      appId: id,
      field: 'baseUrl',
      message: urlResult.reason ?? 'baseUrl inválida.',
    });
    return { valid: false, errors };
  }

  const category = rec['category'] as AppCategory;
  if (!VALID_CATEGORIES.has(category)) {
    errors.push({
      source,
      appId: id,
      field: 'category',
      message: `Categoría no reconocida: "${String(rec['category'])}".`,
    });
    return { valid: false, errors };
  }

  if (!name || !description) {
    return { valid: false, errors };
  }

  const icon = asNonEmptyString(rec['icon']) ?? 'assets/brand/orbit-mark.svg';
  const cover = asNonEmptyString(rec['cover']) ?? '';
  const accentRaw = asNonEmptyString(rec['accentColor']);
  const accentColor = accentRaw && HEX_COLOR_RE.test(accentRaw) ? accentRaw : '#2563EB';
  const launch = parseLaunchConfig(rec['launch']);
  const compatibility: AppCompatibility = VALID_COMPATIBILITY.has(
    rec['compatibility'] as AppCompatibility,
  )
    ? (rec['compatibility'] as AppCompatibility)
    : 'pending_validation';

  const repoRaw = asNonEmptyString(rec['repositoryUrl']);
  const repositoryUrl = repoRaw && validateExternalLink(repoRaw) ? repoRaw : undefined;

  const groups: ProductToolGroup[] = [];
  const allTools: ProductTool[] = [];
  const seenToolIds = new Set<string>();

  if (Array.isArray(rec['groups'])) {
    for (const rawGroup of rec['groups']) {
      if (!rawGroup || typeof rawGroup !== 'object') continue;
      const g = rawGroup as Record<string, unknown>;
      const groupId = asNonEmptyString(g['id']);
      const groupName = asNonEmptyString(g['name']);
      if (!groupId || !groupName || !Array.isArray(g['tools'])) {
        errors.push({
          source,
          appId: id,
          field: 'groups',
          message: 'Cada grupo debe incluir id, name y arreglo tools.',
        });
        continue;
      }

      const groupTools: ProductTool[] = [];
      for (const rawTool of g['tools']) {
        if (!rawTool || typeof rawTool !== 'object') continue;
        const t = rawTool as Record<string, unknown>;
        const toolId = asNonEmptyString(t['id']);
        const toolName = asNonEmptyString(t['name']);
        const toolDesc = asNonEmptyString(t['description']);
        if (!toolId || !TOOL_ID_RE.test(toolId) || !toolName || !toolDesc) {
          errors.push({
            source,
            appId: id,
            field: 'tools',
            message: `Herramienta inválida en grupo "${groupId}".`,
          });
          continue;
        }
        if (seenToolIds.has(toolId)) {
          errors.push({
            source,
            appId: id,
            field: 'tools',
            message: `Herramienta duplicada "${toolId}" en producto "${id}".`,
          });
          continue;
        }

        const route = asNonEmptyString(t['route']) ?? undefined;
        const resolvedUrl = resolveToolUrl(urlResult.normalizedUrl, route);
        if (!resolvedUrl) {
          errors.push({
            source,
            appId: id,
            field: 'tools.route',
            message: `Ruta insegura o fuera de origen para herramienta "${toolId}": ${String(route)}`,
          });
          continue;
        }

        const executable = Boolean(t['executable'] === true && route);
        seenToolIds.add(toolId);

        const tool: ProductTool = {
          id: toolId,
          key: `tool:${id}:${toolId}`,
          productId: id,
          productName: name,
          productIcon: icon,
          productAccentColor: accentColor,
          groupId,
          groupName,
          name: toolName,
          description: toolDesc,
          route,
          resolvedUrl,
          executable,
          keywords: asStringArray(t['keywords']),
        };
        groupTools.push(tool);
        allTools.push(tool);
      }

      if (groupTools.length > 0) {
        groups.push({ id: groupId, name: groupName, tools: groupTools });
      }
    }
  }

  return {
    valid: errors.length === 0,
    product: {
      id,
      name,
      tagline,
      description,
      url: urlResult.normalizedUrl,
      origin: urlResult.origin,
      repositoryUrl,
      category,
      icon,
      cover,
      accentColor,
      launch,
      compatibility,
      compatibilityNote: asNonEmptyString(rec['compatibilityNote']) ?? undefined,
      keywords: asStringArray(rec['keywords']),
      capabilities: asStringArray(rec['capabilities']),
      groups,
      tools: allTools,
    },
    errors,
  };
}
