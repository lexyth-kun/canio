import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import * as markup from './src/render/markup.js';

const r = (p) => fileURLToPath(new URL(p, import.meta.url));

// Mengisi placeholder <!--@nama--> di index.html dengan markup statis dari data seri.
function canioMarkup() {
  const slots = {
    jsonld: markup.jsonLd,
    'hero-chips': markup.heroChips,
    'series-nav': markup.seriesNav,
    'series-cards': markup.seriesCards,
    steps: markup.steps,
    faq: markup.faq,
    'mitra-checks': markup.mitraChecks,
    'pack-note': () => markup.PACK,
  };
  return {
    name: 'canio-markup',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/<!--@([a-z-]+)-->/g, (m, key) => (slots[key] ? slots[key]() : m));
      },
    },
  };
}

export default defineConfig({
  plugins: [canioMarkup()],
  build: {
    assetsDir: '_app',
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      input: { main: r('./index.html'), notFound: r('./404.html') },
      output: {
        // three.js & GSAP/Lenis dipisah agar cache vendor bertahan saat kode situs berubah.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]build[\\/]/, priority: 2 },
            { name: 'motion', test: /node_modules[\\/](gsap|lenis)[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
  server: { port: 4182, strictPort: true },
  preview: { port: 4182, strictPort: true },
});
