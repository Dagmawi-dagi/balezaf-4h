<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AboutSectionContent } from '~/composables/useAboutSections'

const props = defineProps<{ section: AboutSectionContent }>()

const active = ref(0)
const tabs = computed(() => props.section.tabs || [])
const current = computed(() => tabs.value[active.value] || tabs.value[0])

watch(tabs, (list) => {
  if (active.value >= list.length) active.value = Math.max(0, list.length - 1)
})
</script>

<template>
  <section v-if="current" class="border-b border-[#dce8d7] bg-white px-6 py-24 sm:py-28 lg:px-12">
    <div class="mx-auto max-w-7xl">
      <div class="mx-auto max-w-3xl text-center">
        <p class="text-xs font-bold uppercase tracking-[0.25em] text-[#65975d]">
          {{ section.eyebrow }}
        </p>
        <h2 class="mt-3 font-serif text-4xl font-semibold text-[#173b2b] sm:text-5xl lg:text-6xl">
          {{ section.title }} <em class="font-normal text-[#65975d]">{{ section.titleItalic }}</em>
        </h2>
        <p class="mt-5 text-base leading-relaxed text-[#527359]">
          {{ section.subtitle }}
        </p>
      </div>

      <div class="mt-12 flex flex-wrap items-center justify-center gap-3">
        <button
          v-for="(item, idx) in tabs"
          :key="item.step + idx"
          type="button"
          class="flex items-center gap-2.5 rounded-full px-6 py-3 text-xs font-semibold transition"
          :class="active === idx ? 'bg-[#173b2b] text-white shadow-md' : 'border border-[#d0ded0] bg-[#f8faf5] text-[#456b4f] hover:bg-[#e4ede1]'"
          @click="active = idx"
        >
          <span class="font-mono text-[10px] opacity-75">{{ item.step }}</span>
          <span>{{ item.tabLabel || item.title }}</span>
        </button>
      </div>

      <div class="mt-8 overflow-hidden rounded-3xl border border-[#dce8d7] bg-white shadow-lg transition-all duration-300">
        <div class="grid lg:grid-cols-[1.1fr_0.9fr]">
          <div class="p-8 sm:p-12">
            <div class="flex flex-wrap items-center gap-3">
              <span class="rounded bg-[#edf4eb] px-2.5 py-1 font-mono text-xs font-bold text-[#2b5837]">
                {{ current.step }}
              </span>
              <span class="text-xs font-bold uppercase tracking-wider text-[#65975d]">
                {{ current.category }}
              </span>
            </div>

            <h3 class="mt-4 font-serif text-3xl font-semibold text-[#173b2b] sm:text-4xl">
              {{ current.title }}
            </h3>

            <p class="mt-3 text-sm font-semibold leading-relaxed text-[#3b6647]">
              {{ current.summary }}
            </p>

            <p class="mt-5 text-sm leading-relaxed text-[#55715a]">
              {{ current.description }}
            </p>

            <div v-if="current.bullets?.filter(Boolean).length" class="mt-8 border-t border-[#edf3ea] pt-6">
              <h4 class="text-xs font-bold uppercase tracking-wider text-[#173b2b]">
                {{ section.highlightsHeading }}
              </h4>
              <ul class="mt-3 grid gap-2.5 sm:grid-cols-2">
                <li
                  v-for="(highlight, highlightIdx) in current.bullets.filter(Boolean)"
                  :key="highlight + highlightIdx"
                  class="flex items-center gap-2 text-xs font-medium text-[#2d5837]"
                >
                  <span class="text-[#52965b]">✓</span>
                  <span>{{ highlight }}</span>
                </li>
              </ul>
            </div>

            <div class="mt-10 flex items-center justify-between border-t border-[#edf3ea] pt-6">
              <button
                type="button"
                :disabled="active === 0"
                class="rounded-full px-4 py-2 text-xs font-semibold text-[#173b2b] transition hover:bg-[#edf5e9] disabled:pointer-events-none disabled:opacity-30"
                @click="active--"
              >
                {{ section.prevLabel }}
              </button>

              <span class="font-mono text-xs text-[#728f76]">
                {{ active + 1 }} {{ section.ofLabel }} {{ tabs.length }}
              </span>

              <button
                type="button"
                :disabled="active === tabs.length - 1"
                class="rounded-full bg-[#173b2b] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#2b593a] disabled:pointer-events-none disabled:opacity-30"
                @click="active++"
              >
                {{ section.nextLabel }}
              </button>
            </div>
          </div>

          <div class="relative flex flex-col justify-between overflow-hidden bg-[#173b2b] p-8 text-white sm:p-12">
            <AmbientPattern />
            <div class="relative">
              <div class="flex items-center justify-between text-xs text-[#9fc495]">
                <span class="uppercase tracking-widest">{{ section.blueprintTitle }}</span>
                <span class="font-mono">0{{ active + 1 }}</span>
              </div>

              <h4 class="mt-6 font-serif text-2xl font-bold text-white sm:text-3xl">
                {{ current.tag }}
              </h4>

              <p class="mt-4 text-xs leading-relaxed text-[#c6dfbc]">
                {{ section.blueprintDesc }}
              </p>
            </div>

            <div v-if="current.metrics?.length" class="relative mt-8 space-y-4 rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-xs">
              <div
                v-for="(metric, metricIdx) in current.metrics"
                :key="metric.label + metricIdx"
                class="flex items-center justify-between text-xs"
              >
                <span class="text-[#9fc495]">{{ metric.label }}</span>
                <span class="font-semibold text-white">{{ metric.value }}</span>
              </div>
            </div>

            <div class="relative mt-8 border-t border-white/10 pt-4 text-right">
              <NuxtLink
                :to="section.linkHref || '/community'"
                class="text-xs font-semibold text-[#b8d7af] transition hover:text-white"
              >
                {{ section.linkLabel }}
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
