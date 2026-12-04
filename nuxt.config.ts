import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  devtools: { enabled: false },
  devServer: {
    host: '127.0.0.1',
    port: 3000,
  },
  runtimeConfig: {
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://balezaf.com',
    },
  },
  nitro: {
    // Pre-compress public JS/CSS/images at build time so the Node server can
    // serve the much smaller .br/.gz variants.
    compressPublicAssets: true,
    experimental: {
      websocket: true,
    },
  },
  routeRules: {
    // Public files in /public are not hashed, but they rarely change. Give them
    // a long cache lifetime instead of making every visit re-download the fonts.
    '/fonts/**': {
      headers: { 'cache-control': 'public, max-age=31536000, immutable' },
    },
    '/images/**': {
      headers: { 'cache-control': 'public, max-age=31536000, immutable' },
    },
    '/_nuxt/**': {
      headers: { 'cache-control': 'public, max-age=31536000, immutable' },
    },
  },
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Balezaf Alcohol & Liquors Factory PLC',
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '192x192', href: '/favicon-192x192.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/dm-sans-latin.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/playfair-latin.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/playfair-italic-latin.woff2', crossorigin: 'anonymous' },
      ],
      meta: [
        {
          name: 'description',
          content: 'Authentic Ethiopian spirits, signature gins, vodkas, and craft liqueurs distilled in Addis Ababa.',
        },
        { name: 'theme-color', content: '#173b2b' },
      ],
    },
  },
})
