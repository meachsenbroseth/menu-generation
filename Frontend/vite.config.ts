import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
      server: {
        host: '0.0.0.0',
        allowedHosts: [
            'scissorlike-carl-incompatibly.ngrok-free.dev',
        ],
        proxy: {
          '/sitemap.xml': {
            target: 'http://localhost:3000',
            changeOrigin: true,
          },
        },
    },
})