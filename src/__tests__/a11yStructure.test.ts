// Static source guards for the accessibility primitives the app ships.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('accessibility structural pins', () => {
  it('skip-navigation link present in the app shell', () => {
    const app = read('App.tsx');
    expect(app).toMatch(/skip-link/);
    expect(app).toMatch(/#main-content/);
  });

  it('every page-level main landmark carries the skip target id', () => {
    const pages = readdirSync(join(root, 'pages'))
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => read(join('pages', f)));
    const withMain = pages.filter((p) => /<main[\s>]/.test(p));
    expect(withMain.length).toBeGreaterThan(0);
    for (const p of withMain) {
      expect(p).toMatch(/<main[^>]*id="main-content"/);
      expect(p).toMatch(/<main[^>]*id="main-content"[^>]*tabIndex/);
    }
  });

  it('skip-link focus styles exist in the stylesheet', () => {
    const css = read('index.css');
    expect(css).toMatch(/\.skip-link:focus-visible/);
  });

  it('horizontally scrollable regions are keyboard-focusable (axe scrollable-region-focusable)', () => {
    // axe-proven in production: the mobile proof grid converts to a snap-scroll
    // strip on small viewports — without focusability keyboard users cannot
    // scroll it at all.
    const index = read('pages/Index.tsx');
    expect(index).toMatch(/nss-proof-grid[^>]*tabIndex={0}/);
    expect(index).toMatch(/aria-label="Programme statistics"/);
  });

  it('reduced-motion protection present', () => {
    const css = read('index.css');
    expect(css).toMatch(/prefers-reduced-motion/);
  });

  it('error boundary wraps the app tree', () => {
    // The invariant is root-of-tree mounting; repos mount in main.tsx or App.tsx.
    const main = read('main.tsx') + read('App.tsx');
    expect(main).toMatch(/ErrorBoundary/);
  });
});

describe('narrow-screen admin chrome and install prompt pins', () => {
  it('admin header wraps the reports action instead of clipping at 320px', () => {
    const dashboard = read('pages/AdminDashboard.tsx');
    expect(dashboard).toMatch(/flex flex-wrap items-center justify-between gap-2 mb-4 px-1/);
  });

  it('PWA install dismissal button has an accessible name', () => {
    const prompt = read('components/PWAInstallPrompt.tsx');
    expect(prompt).toMatch(/aria-label="Dismiss install prompt"/);
  });
});

describe('notification accessibility pins', () => {
  it('uses a valid named notification region without hidden focus proxies or list misuse', () => {
    const toaster = read('components/ui/toaster.tsx');
    expect(toaster).not.toContain('ToastPrimitives');
    expect(toaster).not.toContain('<ol');
    expect(toaster).toContain('role="region"');
    expect(toaster).toContain('aria-label="Notifications"');
    expect(toaster).toContain('role="status"');
    expect(toaster).toContain('aria-label="Dismiss notification"');
  });
});

describe('destructive notification contrast pins', () => {
  it('light destructive token is dark enough for light foreground text', () => {
    const css = read('index.css');
    expect(css).toContain('--destructive: 0 72.2% 50.6%;');
    const toaster = read('components/ui/toaster.tsx');
    expect(toaster).toContain('group-[.destructive]:text-white');
  });
});
