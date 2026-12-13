import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Le contenu pédagogique (Markdown) vit dans ../content : on autorise Vite à le lire.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { fs: { allow: ['..'] } },
  test: { environment: 'node' },
});
