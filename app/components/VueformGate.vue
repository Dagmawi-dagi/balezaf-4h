<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useNuxtApp } from '#app'

let installed = false
let installPromise: Promise<void> | null = null

async function ensureVueformInstalled() {
  if (installed) return
  if (!installPromise) {
    installPromise = (async () => {
      const [{ default: Vueform }, { default: vueformConfig }] = await Promise.all([
        import('@vueform/vueform'),
        import('../../vueform.config'),
        import('@vueform/vueform/dist/vueform.css'),
      ])
      const nuxtApp = useNuxtApp()
      nuxtApp.vueApp.use(Vueform, vueformConfig)
      installed = true
    })()
  }
  await installPromise
}

const ready = ref(installed)

onMounted(async () => {
  if (!ready.value) {
    await ensureVueformInstalled()
    ready.value = true
  }
})
</script>

<template>
  <slot v-if="ready" />
  <div v-else class="py-8 text-center text-xs text-[#617b66]">
    Loading form…
  </div>
</template>
