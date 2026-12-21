import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Trong Docker, API nằm ở service `api`; chạy ngoài Docker thì ở localhost.
const api = process.env.API_PROXY ?? 'http://localhost:8080';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    watch: process.env.VITE_POLL ? { usePolling: true, interval: 300 } : undefined,
    proxy: {
      '/api': api,
      '/sitemap.xml': api,
      '/robots.txt': api,
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Tách echarts ra chunk riêng để trang shop tải nhanh (điểm Lighthouse)
        manualChunks: { echarts: ['echarts', 'echarts-for-react'] },
      },
    },
  },
});
