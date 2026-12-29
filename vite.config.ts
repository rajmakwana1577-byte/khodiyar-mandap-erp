import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Inject all generated dist assets (JS, CSS, Noto Sans Gujarati woff2 fonts, icons)
 * into dist/sw.js so the app works 100% offline immediately after first load on
 * GitHub Pages or any subpath deployment.
 */
function injectPrecachePlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'khodiyar-sw-precache',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const swPath = join(outDir, 'sw.js');
      let swSource = '';
      try {
        swSource = readFileSync(swPath, 'utf-8');
      } catch {
        return;
      }

      const collected: string[] = [];
      const walk = (dir: string) => {
        for (const entry of readdirSync(dir)) {
          const full = join(dir, entry);
          const st = statSync(full);
          if (st.isDirectory()) {
            walk(full);
          } else {
            const rel = relative(outDir, full).replace(/\\/g, '/');
            if (rel === 'sw.js' || rel.endsWith('.map')) continue;
            collected.push(`./${rel}`);
          }
        }
      };
      walk(outDir);

      const cacheList = Array.from(new Set(['./', ...collected])).sort();
      const buildVersion = `khodiyar-mandap-erp-v2-${Date.now().toString(36)}`;
      const updated = swSource
        .replace(/__CACHE_VERSION__/g, buildVersion)
        .replace('/*__PRECACHE_MANIFEST__*/[]', JSON.stringify(cacheList, null, 2));
      writeFileSync(swPath, updated, 'utf-8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), injectPrecachePlugin()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts')) return 'charts';
            if (id.includes('lucide-react')) return 'icons';
            if (id.includes('idb')) return 'db';
          }
        },
      },
    },
  },
});
