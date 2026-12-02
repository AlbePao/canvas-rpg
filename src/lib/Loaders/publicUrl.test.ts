import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolvePublicUrl } from './publicUrl';

describe('resolvePublicUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('prefixes root-relative paths with the base URL', () => {
    vi.stubEnv('BASE_URL', '/canvas-rpg/');

    expect(resolvePublicUrl('/json/config/items.json')).toBe('/canvas-rpg/json/config/items.json');
  });

  it('supports a relative base URL', () => {
    vi.stubEnv('BASE_URL', './');

    expect(resolvePublicUrl('/sprites/hero-sheet.png')).toBe('./sprites/hero-sheet.png');
  });

  it('leaves absolute and protocol-relative URLs untouched', () => {
    vi.stubEnv('BASE_URL', '/canvas-rpg/');

    expect(resolvePublicUrl('https://example.com/a.png')).toBe('https://example.com/a.png');
    expect(resolvePublicUrl('//cdn.example.com/a.png')).toBe('//cdn.example.com/a.png');
    expect(resolvePublicUrl('sprites/a.png')).toBe('sprites/a.png');
  });
});
