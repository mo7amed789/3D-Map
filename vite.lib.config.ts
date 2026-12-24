import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Library build for integration into a host app (e.g. Ehgezly).
// React stays external; the host provides it. CSS (Tailwind utilities used
// by the component + diorama styles) is emitted as clinic-3d-map.css.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist-lib',
    sourcemap: false,
    lib: {
      entry: 'src/lib/index.ts',
      formats: ['es'],
      fileName: () => 'clinic-3d-map.js',
      cssFileName: 'clinic-3d-map',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
    },
  },
});
