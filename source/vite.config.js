import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: { output: { entryFileNames: 'assets/site-showcase-[hash].js', chunkFileNames: 'assets/site-showcase-[name]-[hash].js', assetFileNames: asset => asset.names?.some(name => name.endsWith('.css')) ? 'assets/site-showcase-[hash][extname]' : 'assets/[name]-[hash][extname]' } },
  },
});
