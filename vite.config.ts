/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  // Móviles de hace unos años incluidos.
  build: { target: ['es2020', 'safari14', 'chrome87'] },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Fructosa',
        short_name: 'Fructosa',
        description: 'Semáforo de alimentos para la malabsorción de fructosa',
        lang: 'es',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        theme_color: '#12463a',
        background_color: '#f3f7f4',
        icons: [
          { src: 'icons/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        // Pesan varios megas: se bajan la primera vez que se usa la cámara y se quedan guardados.
        globIgnores: ['ocr/**'],
        runtimeCaching: [
          {
            urlPattern: /\/ocr\/|\.wasm$/,
            handler: 'CacheFirst',
            options: { cacheName: 'lectores-1' },
          },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
