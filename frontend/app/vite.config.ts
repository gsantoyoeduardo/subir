import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      jspdf: path.resolve(__dirname, '../node_modules/jspdf/dist/jspdf.es.min.js'),
      'jspdf-autotable': path.resolve(__dirname, '../node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.js'),
    },
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/tenant': {
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:8000',
        changeOrigin: true,
      },
      '/auth': {
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:8000',
        changeOrigin: true,
      },
      '/api': {
        target: process.env.VITE_PROXY_TARGET || 'http://backend:8000',
        changeOrigin: true,
      },
    },
  },
})
