import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // In development, send /api requests to the Flask backend.
  server: { proxy: { '/api': 'http://localhost:5000' } },
})
