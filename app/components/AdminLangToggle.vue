<script setup lang="ts">
defineProps<{ modelValue: 'en' | 'am' }>()
defineEmits<{ (e: 'update:modelValue', value: 'en' | 'am'): void }>()
</script>

<template>
  <div class="flex items-center rounded-md border border-[#cddfc9] bg-white p-0.5">
    <button
      type="button"
      class="rounded px-2.5 py-1 text-[11px] font-medium transition"
      :class="modelValue === 'en' ? 'bg-[#edf4eb] font-semibold text-[#173b2b]' : 'text-[#6e8a72] hover:text-[#173b2b]'"
      @click="$emit('update:modelValue', 'en')"
    >
      English
    </button>
    <button
      type="button"
      class="rounded px-2.5 py-1 text-[11px] font-medium transition"
      :class="modelValue === 'am' ? 'bg-[#edf4eb] font-semibold text-[#173b2b]' : 'text-[#6e8a72] hover:text-[#173b2b]'"
      @click="$emit('update:modelValue', 'am')"
    >
      አማርኛ
    </button>
  </div>
</template>
