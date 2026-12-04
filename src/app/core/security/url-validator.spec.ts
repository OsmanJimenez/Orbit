import { describe, expect, it } from 'vitest';
import { isAllowedHost, validateAppUrl, validateExternalLink } from './url-validator';

describe('url-validator', () => {
  it('accepts authorized HTTPS ecosystem origins', () => {
    expect(validateAppUrl('https://osmanjimenez.github.io/Fluxen/', { allowLocal: false })).toEqual({
      valid: true,
      normalizedUrl: 'https://osmanjimenez.github.io/Fluxen/',
      origin: 'https://osmanjimenez.github.io',
    });
    expect(validateAppUrl('https://fusatour.osmanjimenez.dev/', { allowLocal: false }).valid).toBe(true);
    expect(validateAppUrl('https://atralume.osmanjimenez.dev/', { allowLocal: false }).valid).toBe(true);
  });

  it('rejects HTTP, javascript:, data:, credentials, and unauthorized hosts', () => {
    expect(validateAppUrl('http://osmanjimenez.github.io/Fluxen/', { allowLocal: false }).valid).toBe(false);
    expect(validateAppUrl('javascript:alert(1)', { allowLocal: false }).valid).toBe(false);
    expect(validateAppUrl('data:text/html,<h1>x</h1>', { allowLocal: false }).valid).toBe(false);
    expect(validateAppUrl('https://user:pass@fusatour.osmanjimenez.dev/', { allowLocal: false }).valid).toBe(false);
    expect(validateAppUrl('https://evil.example.com/', { allowLocal: false }).valid).toBe(false);
    expect(validateAppUrl('https://osmanjimenez.dev.evil.com/', { allowLocal: false }).valid).toBe(false);
  });

  it('allows localhost only when allowLocal is true', () => {
    expect(validateAppUrl('http://localhost:4350/test-app.html', { allowLocal: true }).valid).toBe(true);
    expect(validateAppUrl('http://localhost:4350/test-app.html', { allowLocal: false }).valid).toBe(false);
    expect(isAllowedHost('127.0.0.1', true)).toBe(true);
    expect(isAllowedHost('127.0.0.1', false)).toBe(false);
  });

  it('validates external repository links as HTTPS only', () => {
    expect(validateExternalLink('https://github.com/OsmanJimenez/Orbit')).toBe(true);
    expect(validateExternalLink('http://github.com/OsmanJimenez/Orbit')).toBe(false);
  });
});
