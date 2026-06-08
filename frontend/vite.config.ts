import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // 개발 중 백엔드(8000)로 프록시 — CORS 회피
    proxy: {
      // 127.0.0.1 명시 — localhost가 ::1로 풀려 IPv4 백엔드에 못 닿는 문제 회피
      '/api': 'http://127.0.0.1:8000',
    },
  },
})
