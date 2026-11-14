import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  devtools: { enabled: false },
  devServer: {
    host: '127.0.0.1',
    port: 3000,
  },
  modules: ['@vueform/nuxt'],
  runtimeConfig: {
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://balezaf.com',
    },
  },
  nitro: {
    experimental: {
      websocket: true,
    },
  },
  css: ['~/assets/css/main.css', '@vueform/vueform/dist/vueform.css'],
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
      meta: [
        {
          name: 'description',
          content: 'Authentic Ethiopian spirits, signature gins, vodkas, and craft liqueurs distilled in Addis Ababa.',
        },
      ],
    },
  },
})
