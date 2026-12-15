import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // PWA : Service Worker Workbox écrit dans src/sw.js (CDC F10, §4.3, §5)
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'prompt',
      injectRegister: false, // enregistrement dans src/components/PwaPrompt.jsx
      manifest: false, // public/manifest.json est servi tel quel
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,json}'],
        // Scène 3D de la page d'accueil (three.js, 1 Mo) et modèle 3D : hors précache.
        globIgnores: ['**/models/**', '**/assets/SmartParcelScene-*.js'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      devOptions: {
        enabled: true, // le mode hors ligne fonctionne aussi avec `npm run dev`
        type: 'module',
        navigateFallback: 'index.html',
      },
    }),
  ],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
