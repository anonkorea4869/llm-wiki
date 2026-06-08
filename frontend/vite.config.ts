import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // 127.0.0.1 바인딩 — 기본 localhost가 ::1로만 떠 127.0.0.1 접속이 안 되는 문제 해결
    // (localhost 는 폴백으로 계속 동작). LAN 노출까지 원하면 host: true 로.
    host: '127.0.0.1',
    port: 3100,
    // 개발 중 백엔드(3101)로 프록시 — CORS 회피
    proxy: {
      // 127.0.0.1 명시 — localhost가 ::1로 풀려 IPv4 백엔드에 못 닿는 문제 회피
      '/api': 'http://127.0.0.1:3101',
    },
  },
})
