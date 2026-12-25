// Vite config: React plugin, Tailwind 4 plugin aur dev proxy.
// Proxy ki wajah se browser ko /api same-origin lagta hai, to refresh cookie (httpOnly) bina CORS masle ke chalti hai.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
