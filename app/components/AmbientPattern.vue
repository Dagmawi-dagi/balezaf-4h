<script setup lang="ts">
withDefaults(defineProps<{ color?: string }>(), {
  color: '#c6dfbc',
})
</script>

<template>
  <!-- Subtle Ambient Background Pattern -->
  <div
    aria-hidden="true"
    class="pointer-events-none absolute inset-0 opacity-10"
    :style="{
      backgroundImage: `radial-gradient(${color} 1px, transparent 1px)`,
      backgroundSize: '24px 24px',
    }"
  ></div>
</template>
