export interface UrlValidationResult {
  readonly valid: boolean;
  readonly normalizedUrl?: string;
  readonly origin?: string;
  readonly reason?: string;
}

const ALLOWED_EXACT_HOSTS = new Set<string>([
  'osmanjimenez.github.io',
  'osmanjimenez.dev',
]);

const ALLOWED_SUFFIX = '.osmanjimenez.dev';

const LOCAL_HOSTS = new Set<string>(['localhost', '127.0.0.1']);

export function isLocalRuntime(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return LOCAL_HOSTS.has(window.location.hostname);
}

export function isAllowedHost(hostname: string, allowLocal = isLocalRuntime()): boolean {
  const lower = hostname.toLowerCase();
  if (ALLOWED_EXACT_HOSTS.has(lower)) {
    return true;
  }
  if (lower.endsWith(ALLOWED_SUFFIX) && lower.length > ALLOWED_SUFFIX.length) {
    return true;
  }
  if (allowLocal && LOCAL_HOSTS.has(lower)) {
    return true;
  }
  return false;
}

export function validateAppUrl(
  rawUrl: string,
  options: { readonly allowLocal?: boolean } = {},
): UrlValidationResult {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return { valid: false, reason: 'La URL está vacía.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'La URL no tiene un formato válido.' };
  }

  const allowLocal = options.allowLocal ?? isLocalRuntime();
  const isLocalHost = LOCAL_HOSTS.has(parsed.hostname.toLowerCase());

  if (parsed.protocol !== 'https:' && !(allowLocal && isLocalHost && parsed.protocol === 'http:')) {
    return {
      valid: false,
      reason: `Protocolo no autorizado (${parsed.protocol}). Solo se permite HTTPS.`,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      reason: 'Las URLs con credenciales embebidas no están permitidas.',
    };
  }

  if (!isAllowedHost(parsed.hostname, allowLocal)) {
    return {
      valid: false,
      reason: `Origen no autorizado: ${parsed.hostname}.`,
    };
  }

  return {
    valid: true,
    normalizedUrl: parsed.href,
    origin: parsed.origin,
  };
}

export function validateExternalLink(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
