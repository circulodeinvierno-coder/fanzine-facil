import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      // Evita que archivos temporales de algunos editores bloqueen el watcher en Windows.
      ignored: [
        '**/*.tmpdir/**',
        '**/.tmp/**',
        '**/.research/**',
        '**/.tools/**',
        '**/.npm-cache/**',
        '**/.gh-config/**',
        '**/.vercel*/**',
        '**/LocalLow/**',
      ],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('pdf-lib')) return 'pdf-lib';
          if (id.includes('pdfjs-dist')) return 'pdfjs';
          if (id.includes('@dnd-kit')) return 'dnd-kit';
          if (id.includes('lucide-react')) return 'icons';
          if (id.includes('react') || id.includes('scheduler')) return 'react';
          return 'vendor';
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
