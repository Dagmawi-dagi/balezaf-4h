<script setup lang="ts">
import { useLanguage } from '~/composables/useLanguage'

const { refreshLocales, localesLoaded } = useLanguage()

await useAsyncData(
  'balezaf-locales-ssr',
  async () => {
    if (!localesLoaded.value) {
      await refreshLocales()
    }
    return true
  },
  { server: true }
)
</script>

<template>
  <NuxtPage />
</template>
