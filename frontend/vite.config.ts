import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The dev server proxies /api to the Django backend so the frontend can use
// same-origin relative URLs (no CORS in dev, simpler axios baseURL).
// Proxy target is configurable so the same config works both locally
// (defaults to localhost) and inside Docker Compose (BACKEND_URL=http://backend:8000).
const backend = process.env.BACKEND_URL || 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true, // bind 0.0.0.0 so the dev server is reachable from outside the container
    port: 5173,
    proxy: {
      '/api': {
        target: backend,
        changeOrigin: true,
      },
    },
  },
})
