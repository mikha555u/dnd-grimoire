import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      ignored: ['**/dist-standalone/**', '**/dist/**', '**/tsconfig.tsbuildinfo']
    }
  },
  build: {
    target: 'esnext'
  }
});
