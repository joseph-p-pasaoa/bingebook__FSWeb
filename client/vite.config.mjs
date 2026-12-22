import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: { port: 11222 },
  build: { outDir: 'build' }, // the Express server serves this folder in production
  test: { environment: 'jsdom' }
});
