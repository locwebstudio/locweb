import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Ensures clean directory URL /demo/dental/ resolves to /demo/dental/index.html in dev.
      {
        name: 'serve-static-subpages',
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url === '/demo/dental' || req.url === '/demo/dental/') {
              req.url = '/demo/dental/index.html';
            }
            next();
          });
        },
      },
      // Copies static site files into dist/ so both zero-build Cloudflare Pages
      // and Vite preview/build serve identical static assets.
      {
        name: 'copy-static-site-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const copies: Array<[string, string]> = [
            ['assets', 'assets'],
            ['demo', 'demo'],
            ['favicon.svg', 'favicon.svg'],
            ['_headers', '_headers'],
            ['robots.txt', 'robots.txt'],
            ['sitemap.xml', 'sitemap.xml'],
          ];
          for (const [srcRel, destRel] of copies) {
            const srcPath = path.resolve(__dirname, srcRel);
            const destPath = path.resolve(distDir, destRel);
            if (fs.existsSync(srcPath)) {
              fs.cpSync(srcPath, destPath, {recursive: true, force: true});
            }
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
