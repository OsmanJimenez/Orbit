import { validateAppUrl, validateExternalLink } from '../security/url-validator';
import {
  AppAction,
  AppCategory,
  AppCompatibility,
  AppIframePermissions,
  AppLaunchMode,
  OrbitApp,
  RegistryValidationError,
  RegistryValidationResult,
} from './app-registry.models';

const VALID_CATEGORIES = new Set<AppCategory>([
  'productivity',
  'media',
  'utilities',
  'development',
  'exploration',
]);

const VALID_LAUNCH_MODES = new Set<AppLaunchMode>(['embedded', 'external']);

const VALID_COMPATIBILITY = new Set<AppCompatibility>([
  'compatible',
  'compatible_with_limitations',
  'requires_adjustments',
  'external_only',
  'pending_validation',
]);

const DEFAULT_SANDBOX: readonly string[] = [
  'allow-scripts',
  'allow-same-origin',
  'allow-forms',
  'allow-downloads',
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const ID_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;

function asNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim());
}

function parseActions(raw: unknown, appId: string, index: number, errors: RegistryValidationError[]): AppAction[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    errors.push({ index, appId, field: 'actions', message: 'actions debe ser un arreglo.' });
    return [];
  }

  const actions: AppAction[] = [];
  const seenActionIds = new Set<string>();

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const id = asNonEmptyString(rec['id']);
    const name = asNonEmptyString(rec['name']);
    if (!id || !name) {
      errors.push({
        index,
        appId,
        field: 'actions',
        message: 'Cada acción debe incluir id y name.',
      });
      continue;
    }
    if (seenActionIds.has(id)) {
      errors.push({
        index,
        appId,
        field: 'actions',
        message: `Acción duplicada: "${id}".`,
      });
      continue;
    }
    seenActionIds.add(id);
    actions.push({
      id,
      name,
      keywords: asStringArray(rec['keywords']),
    });
  }

  return actions;
}

function parseIframePermissions(raw: unknown): AppIframePermissions {
  if (!raw || typeof raw !== 'object') {
    return { allow: [], sandbox: DEFAULT_SANDBOX };
  }
  const rec = raw as Record<string, unknown>;
  const allow = asStringArray(rec['allow']);
  const sandbox = asStringArray(rec['sandbox']);
  return {
    allow,
    sandbox: sandbox.length > 0 ? sandbox : DEFAULT_SANDBOX,
  };
}

export function validateRegistryDocument(
  raw: unknown,
  options: { readonly allowLocal?: boolean } = {},
): RegistryValidationResult {
  const errors: RegistryValidationError[] = [];

  if (!raw || typeof raw !== 'object') {
    return {
      valid: false,
      schemaVersion: 0,
      applications: [],
      errors: [{ field: 'root', message: 'El registro JSON debe ser un objeto válido.' }],
    };
  }

  const doc = raw as Record<string, unknown>;
  const schemaVersion = typeof doc['schemaVersion'] === 'number' ? doc['schemaVersion'] : 0;
  if (schemaVersion !== 1) {
    errors.push({
      field: 'schemaVersion',
      message: `Versión de esquema no soportada (${String(doc['schemaVersion'])}). Se esperaba 1.`,
    });
  }

  if (!Array.isArray(doc['applications'])) {
    errors.push({
      field: 'applications',
      message: 'El campo "applications" debe ser un arreglo.',
    });
    return { valid: false, schemaVersion, applications: [], errors };
  }

  const applications: OrbitApp[] = [];
  const seenIds = new Set<string>();

  doc['applications'].forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      errors.push({ index, field: 'application', message: 'La entrada de aplicación debe ser un objeto.' });
      return;
    }

    const rec = entry as Record<string, unknown>;
    const id = asNonEmptyString(rec['id']);
    if (!id || !ID_RE.test(id)) {
      errors.push({
        index,
        appId: id ?? undefined,
        field: 'id',
        message: 'El id debe ser minúsculas alfanuméricas con guiones (2-40 caracteres).',
      });
      return;
    }
    if (seenIds.has(id)) {
      errors.push({ index, appId: id, field: 'id', message: `Identificador duplicado: "${id}".` });
      return;
    }

    const name = asNonEmptyString(rec['name']);
    const description = asNonEmptyString(rec['description']);
    const tagline = asNonEmptyString(rec['tagline']) ?? description ?? '';
    const rawUrl = asNonEmptyString(rec['url']);

    if (!name) {
      errors.push({ index, appId: id, field: 'name', message: 'Falta el nombre de la aplicación.' });
      return;
    }
    if (!description) {
      errors.push({ index, appId: id, field: 'description', message: 'Falta la descripción.' });
      return;
    }
    if (!rawUrl) {
      errors.push({ index, appId: id, field: 'url', message: 'Falta la URL de la aplicación.' });
      return;
    }

    const urlResult = validateAppUrl(rawUrl, options);
    if (!urlResult.valid || !urlResult.normalizedUrl || !urlResult.origin) {
      errors.push({
        index,
        appId: id,
        field: 'url',
        message: urlResult.reason ?? 'URL inválida.',
      });
      return;
    }

    const category = rec['category'] as AppCategory;
    if (!VALID_CATEGORIES.has(category)) {
      errors.push({
        index,
        appId: id,
        field: 'category',
        message: `Categoría no reconocida: "${String(rec['category'])}".`,
      });
      return;
    }

    const launchMode: AppLaunchMode = VALID_LAUNCH_MODES.has(rec['launchMode'] as AppLaunchMode)
      ? (rec['launchMode'] as AppLaunchMode)
      : 'embedded';

    const compatibility: AppCompatibility = VALID_COMPATIBILITY.has(
      rec['compatibility'] as AppCompatibility,
    )
      ? (rec['compatibility'] as AppCompatibility)
      : 'pending_validation';

    const accentRaw = asNonEmptyString(rec['accentColor']);
    const accentColor = accentRaw && HEX_COLOR_RE.test(accentRaw) ? accentRaw : '#2563EB';

    const repoRaw = asNonEmptyString(rec['repositoryUrl']);
    const repositoryUrl = repoRaw && validateExternalLink(repoRaw) ? repoRaw : undefined;

    seenIds.add(id);
    applications.push({
      id,
      name,
      tagline,
      description,
      url: urlResult.normalizedUrl,
      origin: urlResult.origin,
      repositoryUrl,
      category,
      icon: asNonEmptyString(rec['icon']) ?? 'assets/brand/orbit-mark.svg',
      cover: asNonEmptyString(rec['cover']) ?? '',
      accentColor,
      launchMode,
      compatibility,
      compatibilityNote: asNonEmptyString(rec['compatibilityNote']) ?? undefined,
      iframePermissions: parseIframePermissions(rec['iframePermissions']),
      keywords: asStringArray(rec['keywords']),
      capabilities: asStringArray(rec['capabilities']),
      actions: parseActions(rec['actions'], id, index, errors),
    });
  });

  return {
    valid: errors.length === 0 && applications.length > 0,
    schemaVersion,
    applications,
    errors,
  };
}
