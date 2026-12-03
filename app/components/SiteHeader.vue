<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AmbientPattern from '~/components/AmbientPattern.vue'
import LanguageSwitcher from '~/components/LanguageSwitcher.vue'
import { useLanguage } from '~/composables/useLanguage'
import { formatTelHref, useSiteSettings } from '~/composables/useSiteSettings'

const { t, isAmharic, initLanguage } = useLanguage()
const { contactSettings } = useSiteSettings()

const mobileOpen = ref(false)
const isScrolled = ref(false)

const handleScroll = () => {
  isScrolled.value = window.scrollY > 24
}

onMounted(() => {
  initLanguage()
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
})

const displayAddress = computed(() =>
  isAmharic.value
    ? contactSettings.value.addressAm || t.value.topBar.location
    : contactSettings.value.address || t.value.topBar.location
)

const links = computed(() => [
  { label: t.value.nav.home, to: '/' },
  { label: t.value.nav.about, to: '/about' },
  { label: t.value.nav.community, to: '/community' },
  { label: t.value.nav.products, to: '/products' },
  { label: t.value.nav.news, to: '/news' },
  { label: t.value.nav.order, to: '/order' },
  { label: t.value.nav.careers, to: '/careers' },
])

// Shared active-route styling. Home uses only the exact-active class so it is
// not highlighted on every nested page, while the other links also highlight
// for their child routes (for example /products/:id).
const navActiveClass =
  "text-[#173b2b] after:absolute after:inset-x-0 after:-bottom-1 after:h-[2px] after:rounded-full after:bg-[#07bf9b] after:content-['']"
const mobileNavActiveClass = 'bg-white/10 font-semibold text-[#7fe6cf]'

</script>

<template>
  <header :class="['sticky top-0 z-50 border-b border-[#dfe9da] bg-white text-[#173b2b] transition-shadow duration-300', isScrolled ? 'shadow-[0_8px_24px_rgba(23,59,43,0.08)]' : '']">
    <div class="relative overflow-hidden bg-[#173b2b] text-xs text-white">
      <AmbientPattern />
      <div class="relative mx-auto flex max-w-7xl min-w-0 items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-10">
        <div class="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
          <a :href="formatTelHref(contactSettings.primaryPhone)" class="whitespace-nowrap transition hover:text-[#b8d7af]">{{ contactSettings.primaryPhone }}</a>
          <a v-if="contactSettings.secondaryPhone" :href="formatTelHref(contactSettings.secondaryPhone)" class="hidden whitespace-nowrap transition hover:text-[#b8d7af] sm:inline">{{ contactSettings.secondaryPhone }}</a>
          <a :href="`mailto:${contactSettings.email}`" class="hidden truncate transition hover:text-[#b8d7af] sm:inline">{{ contactSettings.email }}</a>
        </div>
        <div class="flex items-center gap-3 sm:gap-4">
          <span class="hidden items-center gap-2 whitespace-nowrap text-[#b8d7af] md:inline-flex">
            <svg aria-hidden="true" class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z"/>
              <circle cx="12" cy="9" r="2.2"/>
            </svg>
            <span>{{ displayAddress }}</span>
          </span>
          <div class="flex items-center gap-3 border-l border-white/20 pl-3 sm:pl-4" aria-label="Social media links">
            <a href="#" aria-label="TikTok" class="transition hover:text-[#b8d7af]">
              <svg aria-hidden="true" viewBox="0 0 24 24" class="h-4 w-4 fill-current"><path d="M15.2 3h3.1c.3 1.7 1.3 2.9 3 3.3v3.2a8.4 8.4 0 0 1-3-.8v6.2a6.1 6.1 0 1 1-6.1-6.1c.3 0 .7 0 1 .1v3.3a2.9 2.9 0 1 0 1.9 2.7V3Z" /></svg>
            </a>
            <a href="#" aria-label="Facebook" class="transition hover:text-[#b8d7af]">
              <svg aria-hidden="true" viewBox="0 0 24 24" class="h-4 w-4 fill-current"><path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1V10H7.7v3h2.7v8h3.1Z" /></svg>
            </a>
            <a href="#" aria-label="Instagram" class="transition hover:text-[#b8d7af]">
              <svg aria-hidden="true" viewBox="0 0 24 24" class="h-4 w-4 fill-current"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
            </a>
            <a href="#" aria-label="YouTube" class="transition hover:text-[#b8d7af]">
              <svg aria-hidden="true" viewBox="0 0 24 24" class="h-4 w-4 fill-current"><path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.8 2.8 0 0 0-2 2C2 9 2 12 2 12s0 3 .4 4.8a2.8 2.8 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.8 2.8 0 0 0 2-2C22 15 22 12 22 12s0-3-.4-4.8ZM10 15.4V8.6l6 3.4-6 3.4Z" /></svg>
            </a>
          </div>
          <!-- Single Language Switcher directly alongside TikTok, FB, INSTA on first top nav -->
          <div class="border-l border-white/20 pl-3">
            <LanguageSwitcher variant="topbar" />
          </div>
        </div>
      </div>
    </div>
    <div class="mx-auto flex max-w-7xl min-w-0 items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5 lg:px-10">
      <NuxtLink to="/" class="flex min-w-0 shrink items-center gap-2 sm:gap-3" aria-label="Balezaf Alcohol Liquors Factory PLC home">
        <img src="/images/logo.webp" alt="Balezaf Alcohol Liquors Factory PLC logo" width="48" height="48" class="h-10 w-10 shrink-0 rounded-full object-cover sm:h-12 sm:w-12" loading="eager" fetchpriority="high" decoding="async" />
        <div class="min-w-0 max-w-[170px] leading-tight sm:max-w-[220px]">
          <span class="block truncate text-[11px] font-semibold uppercase tracking-[0.06em] sm:text-sm sm:tracking-[0.08em]">Balezaf</span>
          <span class="mt-1 block truncate text-[8px] uppercase tracking-[0.14em] text-[#65975d] sm:text-[9px] sm:tracking-[0.22em]">Alcohol &amp; Liquor Factory</span>
        </div>
      </NuxtLink>

      <div class="flex items-center gap-4">
        <nav class="hidden items-center gap-6 text-sm font-medium xl:flex" aria-label="Main navigation">
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="relative py-1 transition hover:text-[#65975d]"
            :active-class="link.to === '/' ? '' : navActiveClass"
            :exact-active-class="navActiveClass"
          >
            {{ link.label }}
          </NuxtLink>
          <NuxtLink
            to="/contact"
            class="rounded-full bg-[#173b2b] px-5 py-2.5 text-white transition hover:bg-[#35653c]"
            active-class="ring-2 ring-[#07bf9b] ring-offset-2 ring-offset-white"
            exact-active-class="ring-2 ring-[#07bf9b] ring-offset-2 ring-offset-white"
          >
            {{ t.nav.contact }} <span aria-hidden="true">↗</span>
          </NuxtLink>
        </nav>

        <!-- Mobile Menu Toggle Button -->
        <div class="flex items-center gap-2 xl:hidden">
          <button class="rounded-full border border-[#b8d7af] px-3 py-1.5 text-xs font-semibold" aria-label="Toggle menu" @click="mobileOpen = !mobileOpen">
            {{ t.nav.menu }}
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Navigation Drawer -->
    <nav v-if="mobileOpen" class="relative mx-6 mb-5 overflow-hidden rounded-2xl bg-[#173b2b] p-5 text-white xl:hidden" aria-label="Mobile navigation">
      <AmbientPattern />
      <div class="relative flex flex-col gap-1">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="rounded-lg px-3 py-2 transition hover:bg-white/10"
          :active-class="link.to === '/' ? '' : mobileNavActiveClass"
          :exact-active-class="mobileNavActiveClass"
          @click="mobileOpen = false"
        >
          {{ link.label }}
        </NuxtLink>
        <NuxtLink
          to="/contact"
          class="mt-2 rounded-lg border border-white/15 px-3 py-2 font-semibold transition hover:bg-white/10"
          active-class="bg-white/10 text-[#7fe6cf] ring-1 ring-[#07bf9b]"
          exact-active-class="bg-white/10 text-[#7fe6cf] ring-1 ring-[#07bf9b]"
          @click="mobileOpen = false"
        >
          {{ t.nav.contact }} ↗
        </NuxtLink>
      </div>
    </nav>
  </header>
</template>
