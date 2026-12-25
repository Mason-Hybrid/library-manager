import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Khi chạy dev, chuyển /api sang máy chủ Spring Boot ở cổng 8080
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:8080' } },
});
