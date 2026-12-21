import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('static CSP and service-worker security pins', () => {
  it('injects CSP and build identity before active content', () => {
    const config = read('vite.config.ts');
    expect(config).toMatch(/build-commit[\s\S]*injectTo:\s*['"]head-prepend['"]/);
    expect(config).toMatch(/Content-Security-Policy[\s\S]*injectTo:\s*['"]head-prepend['"]/);
  });

  it('ignores only Vite config evaluation artifacts when detecting dirty builds', () => {
    const config = read('vite.config.ts');
    expect(config).toContain('vite\\.config\\.[cm]?[jt]s\\.timestamp-');
    expect(config).not.toContain(".includes('.timestamp-')");
  });

  it('avoids unused external font connectivity and keeps image sources explicit', () => {
    const config = read('vite.config.ts');
    const html = read('index.html');
    expect(config).toContain("connect-src 'self';");
    expect(config).not.toContain('fonts.googleapis.com');
    expect(config).not.toContain('fonts.gstatic.com');
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('fonts.gstatic.com');
    expect(config).toContain('img-src \'self\' data: https://images.unsplash.com');
    expect(config).not.toMatch(/img-src 'self' data: https:;/);
  });

  it('service worker only intercepts same-origin GET requests', () => {
    const sw = read('public/sw.js');
    expect(sw).toContain('event.request.method !== \'GET\'');
    expect(sw).toContain('url.origin !== self.location.origin');
  });

  it('service worker precaches only real shell assets supplied by the build', () => {
    const sw = read('public/sw.js');
    const config = read('vite.config.ts');
    expect(sw).not.toContain('/static/js/bundle.js');
    expect(sw).not.toContain('/static/css/main.css');
    expect(sw).not.toContain('/lovable-uploads/');
    expect(sw).toContain('const PRECACHE_URLS = [];');
    expect(sw).toContain("const CACHE_NAME = 'sports-school-hub-dev';");
    expect(config).toContain('PRECACHE_URLS');
    expect(config).toContain('CACHE_NAME');
    expect(config).toContain('sports-school-hub-${commit}');
    expect(config).toContain('writeBundle');
  });

  it('uses network-first navigation so deployed updates are not hidden by a stale shell', () => {
    const sw = read('public/sw.js');
    expect(sw).toContain("event.request.mode === 'navigate'");
    expect(sw).toMatch(/fetch\(event\.request\)[\s\S]*caches\.match\(['"]\/['"]\)/);
  });
});
