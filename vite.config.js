import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import pkg from './package.json'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Halaman publik yang dibagikan lewat tautan. Perayap WhatsApp dan media sosial tidak menjalankan
// JavaScript, jadi tiap rute di sini mendapat salinan index.html sendiri dengan judul, deskripsi,
// dan gambar pratinjau yang sesuai. Aplikasinya tetap sama.
const SITUS = 'https://akademi.pitcar.co.id'
const HALAMAN_BAGI = [
  {
    path: '/simulasi-kabeng',
    title: 'Simulasi Kepala Bengkel | Akademi Pitcar',
    description: 'Coba jadi Kepala Bengkel selama sepekan: bagi pekerjaan ke enam mekanik, tepati janji ke pelanggan, dan putuskan kasus yang muncul di lantai bengkel. Gratis, langsung main di peramban.',
    image: '/og/simulasi-kabeng.jpg',
    imageAlt: 'Diorama bengkel Pitcar dengan enam lift, mekanik, dan ruang tunggu pelanggan',
  },
]
const aman = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
function halamanBagi() {
  let outDir = 'dist'
  return {
    name: 'halaman-bagi',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir },
    writeBundle() {
      const asal = readFileSync(join(outDir, 'index.html'), 'utf8')
      for (const h of HALAMAN_BAGI) {
        const url = SITUS + h.path
        const meta = [
          `<meta name="description" content="${aman(h.description)}">`,
          `<link rel="canonical" href="${url}">`,
          '<meta property="og:type" content="website">',
          '<meta property="og:site_name" content="Akademi Pitcar">',
          '<meta property="og:locale" content="id_ID">',
          `<meta property="og:url" content="${url}">`,
          `<meta property="og:title" content="${aman(h.title)}">`,
          `<meta property="og:description" content="${aman(h.description)}">`,
          `<meta property="og:image" content="${SITUS + h.image}">`,
          '<meta property="og:image:type" content="image/jpeg">',
          '<meta property="og:image:width" content="1200">',
          '<meta property="og:image:height" content="630">',
          `<meta property="og:image:alt" content="${aman(h.imageAlt)}">`,
          '<meta name="twitter:card" content="summary_large_image">',
          `<meta name="twitter:title" content="${aman(h.title)}">`,
          `<meta name="twitter:description" content="${aman(h.description)}">`,
          `<meta name="twitter:image" content="${SITUS + h.image}">`,
        ].join('\n    ')
        const html = asal
          .replace(/\s*<meta name="description"[^>]*>/, '')
          .replace(/<title>[^<]*<\/title>/, `<title>${aman(h.title)}</title>\n    ${meta}`)
        if (html === asal) throw new Error('halaman-bagi: <title> tidak ditemukan di index.html')
        mkdirSync(join(outDir, h.path), { recursive: true })
        writeFileSync(join(outDir, h.path, 'index.html'), html)
      }
    },
  }
}

const timestamp = new Date().getTime()
const safeVersion = pkg.version.replace(/\./g, '-')

export default defineConfig({
  plugins: [
    vue(),
    halamanBagi(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pitcar.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'JARVIS - Smart Dashboard PITCAR',
        short_name: 'JARVIS',
        description: 'JARVIS - Smart Dashboard PITCAR',
        theme_color: '#B70000',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          {
            src: '/android-chrome-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'  // Combine purposes
          },
          {
            src: '/android-chrome-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: '/apple-touch-icon.png',
            sizes: '180x180',
            type: 'image/png'
          }
        ],
        start_url: '/',
        scope: '/',
        orientation: 'portrait'
      },
      workbox: {
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/sokasistem\.pitcar\.co\.id\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 5 * 60 // 5 minutes
              },
              cacheableResponse: {
                statuses: [0, 200]
              },
              networkTimeoutSeconds: 10 // Timeout after 10 seconds
            }
          }
        ]
      },
      devOptions: {
        enabled: true,
        type: 'module',
        navigateFallback: 'index.html'
      }
    })
  ],
  define: {
    '__APP_VERSION__': JSON.stringify(safeVersion),
    '__BUILD_TIME__': JSON.stringify(new Date().toISOString())
  },
  server: {
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    },
    proxy: {
      '/web': {
        // VITE_PROXY_TARGET=https://akademi.pitcar.co.id npm run dev -> backend Akademi
        target: process.env.VITE_PROXY_TARGET || 'https://sokasistem.pitcar.co.id',
        changeOrigin: true,
        secure: true,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.error('🚨 Proxy error:', err);
          });
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            proxyReq.setHeader('Origin', process.env.VITE_PROXY_TARGET || 'https://sokasistem.pitcar.co.id');
            
            const cookies = req.headers.cookie;
            if (cookies) {
              proxyReq.setHeader('Cookie', cookies);
            }

            // Add version header
            proxyReq.setHeader('X-App-Version', pkg.version);

            console.log('📡 Proxying request:', {
              url: req.url,
              method: req.method,
              timestamp: new Date().toISOString()
            });
          });
          proxy.on('proxyRes', (proxyRes, req, _res) => {
            console.log('✅ Response received:', {
              url: req.url,
              status: proxyRes.statusCode,
              timestamp: new Date().toISOString()
            });
          });
        }
      }
    },
    host: true
  },
  build: {
    manifest: true,
    sourcemap: true,
    rollupOptions: {
      output: {
        entryFileNames: `assets/[name]-${safeVersion}-${timestamp}.[hash].js`,
        chunkFileNames: `assets/[name]-${safeVersion}-${timestamp}.[hash].js`,
        assetFileNames: `assets/[name]-${safeVersion}-${timestamp}.[hash].[ext]`
      }
    },
    // Add these options
    terserOptions: {
      compress: {
        drop_console: true,  // Remove console.logs in production
        drop_debugger: true
      }
    },
    chunkSizeWarningLimit: 1000
  },
  // pdf.js 3.x (UMD) + import worker `?url` membuat pre-bundle dev server gagal.
  optimizeDeps: {
    exclude: ['pdfjs-dist']
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})