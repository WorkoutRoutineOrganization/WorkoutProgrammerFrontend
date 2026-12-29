import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The API doesn't allow requests from other origins, so the browser talks to this
// server, which passes them on. This also works for a phone on the same network.
const proxy = { '/api': process.env.API_URL ?? 'http://127.0.0.1:3000' }

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
})
