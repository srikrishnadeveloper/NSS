import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import { existsSync, readFileSync, writeFileSync } from "fs";

// Build identity: bake the exact commit into deployed HTML so production
// freshness is verifiable with one curl instead of invisible.
function buildCommit() {
  try {
    const sha = execSync('git rev-parse --short=10 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    const raw = execSync('git status --porcelain', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    // vite drops a timestamped temp bundle next to TypeScript configs while
    // evaluating them — that artifact is the build itself, not user dirt.
    const dirty = raw.split('\n').filter((line) => line.trim() && !/vite\.config\.[cm]?[jt]s\.timestamp-/.test(line)).join('\n').trim();
    return dirty ? `${sha}-dirty` : sha;
  } catch {
    return 'unknown';
  }
}
const commit = buildCommit();

const configDir = path.dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8087,
  },
  plugins: [
    react(),
    {
      name: 'build-identity-meta',
      apply: 'build',
      transformIndexHtml() {
        return [
          { tag: 'meta', attrs: { name: 'build-commit', content: commit }, injectTo: 'head-prepend' },
          // Static hosts can't set response headers; CSP travels inside the HTML.
          // script-src 'self' kills inline/event-handler injection — the service
          // worker registration was moved into the bundle for this reason.
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://images.unsplash.com; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; manifest-src 'self'",
            },
            injectTo: 'head-prepend',
          },
        ];
      },
      writeBundle(options, bundle) {
        const outDir = options.dir ? path.resolve(options.dir) : path.resolve(configDir, 'dist');
        const swPath = path.join(outDir, 'sw.js');
        if (!existsSync(swPath)) return;

        const assets = Object.keys(bundle)
          .filter((name) => /^assets\/.+\.(js|css)$/.test(name))
          .sort()
          .map((name) => `/${name}`);
        const precacheUrls = ['/', '/manifest.json', '/brand/app-icon.png', '/brand/crest.png', ...assets];
        const precacheMarker = 'const PRECACHE_URLS = [];';
        const cacheMarker = "const CACHE_NAME = 'sports-school-hub-dev';";
        const source = readFileSync(swPath, 'utf8');
        if (!source.includes(precacheMarker) || !source.includes(cacheMarker)) {
          throw new Error('service-worker build markers missing');
        }
        writeFileSync(
          swPath,
          source
            .replace(cacheMarker, `const CACHE_NAME = 'sports-school-hub-${commit}';`)
            .replace(precacheMarker, `const PRECACHE_URLS = ${JSON.stringify(precacheUrls)};`)
        );
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(configDir, "./src"),
    },
  },
}));
