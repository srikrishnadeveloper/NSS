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
  // 2026-12-24: this pin previously asserted the exact token value 50.6% as a
  // change-detector — while axe measured the rendered error banner at 3.96:1,
  // below the 4.5:1 floor. A pin that freezes a failing value is worse than
  // no pin. The pin now computes the actual WCAG contrast ratio from the HSL
  // tokens and requires the floor mathematically.
  const hslToLuminance = (h: number, s: number, l: number) => {
    const sn = s / 100, ln = l / 100;
    const c = (1 - Math.abs(2 * ln - 1)) * sn;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = ln - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    const f = (v: number) => {
      const vn = v + m;
      return vn <= 0.03928 ? vn / 12.92 : Math.pow((vn + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (l1: number, l2: number) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

  it('light destructive token mathematically meets the 4.5:1 floor against its foreground', () => {
    const css = read('index.css');
    const destructive = css.match(/--destructive:\s*(\d+)\s+([\d.]+)%\s+([\d.]+)%/);
    const foreground = css.match(/--destructive-foreground:\s*(\d+)\s+([\d.]+)%\s+([\d.]+)%/);
    expect(destructive, 'destructive token must exist in parseable HSL form').toBeTruthy();
    expect(foreground, 'destructive-foreground token must exist in parseable HSL form').toBeTruthy();
    const ratio = contrast(
      hslToLuminance(Number(destructive![1]), Number(destructive![2]), Number(destructive![3])),
      hslToLuminance(Number(foreground![1]), Number(foreground![2]), Number(foreground![3])),
    );
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    const toaster = read('components/ui/toaster.tsx');
    expect(toaster).toContain('group-[.destructive]:text-white');
  });
});
