import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' para que funcione igual en GitHub Pages (subcarpeta), Netlify o cualquier hosting estático.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
});
