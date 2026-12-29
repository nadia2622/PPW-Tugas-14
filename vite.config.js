import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Menyalin folder assets/ ke dist/assets/ saat build karena banyak path gambar
// direferensikan sebagai string URL '/assets/...' (data karakter, hero, favicon, seed DB).
function copyStaticAssetsPlugin() {
  return {
    name: 'copy-static-assets',
    apply: 'build',
    closeBundle() {
      const sourceDir = resolve(process.cwd(), 'assets');
      const targetDir = resolve(process.cwd(), 'dist', 'assets');
      if (existsSync(sourceDir)) {
        cpSync(sourceDir, targetDir, { recursive: true, force: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), copyStaticAssetsPlugin()],
  server: {
    port: 5173,
    host: 'localhost',
    open: false,
  },
});
