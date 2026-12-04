<script setup lang="ts">
import { computed } from 'vue'
import AmbientPattern from '~/components/AmbientPattern.vue'
import { useLanguage } from '~/composables/useLanguage'
import { useProducts } from '~/composables/useProducts'
import { formatTelHref, useSiteSettings } from '~/composables/useSiteSettings'

const { t, isAmharic } = useLanguage()
const { products } = useProducts()
const { contactSettings } = useSiteSettings()

const displayAddress = computed(() =>
  isAmharic.value
    ? contactSettings.value.addressAm || t.value.topBar.location
    : contactSettings.value.address || t.value.topBar.location
)

const displayHours = computed(() =>
  isAmharic.value
    ? contactSettings.value.businessHoursAm || contactSettings.value.businessHours
    : contactSettings.value.businessHours
)

const exploreLinks = computed(() => [
  { label: t.value.nav.home, to: '/' },
  { label: t.value.nav.about, to: '/about' },
  { label: t.value.nav.community, to: '/community' },
  { label: t.value.nav.products, to: '/products' },
  { label: t.value.nav.order, to: '/order' },
  { label: t.value.nav.news, to: '/news' },
  { label: t.value.nav.careers, to: '/careers' },
  { label: t.value.nav.contact, to: '/contact' },
  { label: t.value.nav.admin, to: '/admin' },
])

const socialLinks = [
  {
    name: 'TikTok',
    href: '#',
    svg: 'M15.2 3h3.1c.3 1.7 1.3 2.9 3 3.3v3.2a8.4 8.4 0 0 1-3-.8v6.2a6.1 6.1 0 1 1-6.1-6.1c.3 0 .7 0 1 .1v3.3a2.9 2.9 0 1 0 1.9 2.7V3Z',
  },
  {
    name: 'Facebook',
    href: '#',
    svg: 'M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1V10H7.7v3h2.7v8h3.1Z',
  },
  {
    name: 'Instagram',
    href: '#',
    svg: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z',
  },
  {
    name: 'YouTube',
    href: '#',
    svg: 'M21.6 7.2a2.8 2.8 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.8 2.8 0 0 0-2 2C2 9 2 12 2 12s0 3 .4 4.8a2.8 2.8 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.8 2.8 0 0 0 2-2C22 15 22 12 22 12s0-3-.4-4.8ZM10 15.4V8.6l6 3.4-6 3.4Z',
  },
]
</script>

<template>
  <footer class="relative overflow-hidden bg-[#0d271c] text-[#c8ddc4]">
    <AmbientPattern />
    <!-- Main Footer Grid: 12-column layout giving maximum expansive width to the Map container -->
    <div class="relative mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <div class="grid gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
        <!-- Col 1: Brand & Identity (3 of 12 columns) -->
        <div class="space-y-4 sm:col-span-1 lg:col-span-3">
          <NuxtLink
            to="/"
            class="group inline-flex items-center gap-3 text-white transition"
            aria-label="Balezaf Alcohol Liquors Factory PLC home"
          >
            <img
              src="/images/logo.webp"
              alt="Balezaf Alcohol Liquors Factory PLC logo"
              width="48"
              height="48"
              class="h-12 w-12 rounded-full object-cover ring-2 ring-white/10 transition group-hover:ring-[#81ab71]"
              loading="lazy"
              decoding="async"
            />
            <div>
              <span class="block text-sm font-semibold tracking-wider text-white">BALEZAF</span>
              <span class="block text-[10px] tracking-widest text-[#81ab71] uppercase">Alcohol &amp; Liquor Factory</span>
            </div>
          </NuxtLink>

          <p class="max-w-xs text-xs leading-relaxed text-[#a8c0a5]">
            {{ t.footer.tagline }}
          </p>

          <!-- Direct Contact Strip -->
          <div class="space-y-2 pt-1 text-xs text-[#d8e7d4]">
            <a
              :href="formatTelHref(contactSettings.primaryPhone)"
              class="group flex items-center gap-2.5 transition hover:text-[#c6dfbc]"
            >
              <span class="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[10px] text-[#81ab71] group-hover:bg-[#81ab71] group-hover:text-[#0d271c] transition">
                📞
              </span>
              <span>{{ contactSettings.primaryPhone }}</span>
            </a>

            <a
              v-if="contactSettings.secondaryPhone"
              :href="formatTelHref(contactSettings.secondaryPhone)"
              class="group flex items-center gap-2.5 transition hover:text-[#c6dfbc]"
            >
              <span class="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[10px] text-[#81ab71] group-hover:bg-[#81ab71] group-hover:text-[#0d271c] transition">
                📞
              </span>
              <span>{{ contactSettings.secondaryPhone }}</span>
            </a>

            <a
              :href="`mailto:${contactSettings.email}`"
              class="group flex items-center gap-2.5 transition hover:text-[#c6dfbc]"
            >
              <span class="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[10px] text-[#81ab71] group-hover:bg-[#81ab71] group-hover:text-[#0d271c] transition">
                ✉
              </span>
              <span>{{ contactSettings.email }}</span>
            </a>

            <p class="flex items-center gap-2.5 text-xs text-[#a8c0a5]">
              <span class="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[10px] text-[#81ab71]">
                📍
              </span>
              <span>{{ displayAddress }}</span>
            </p>
          </div>
        </div>

        <!-- Col 2: Spirits Portfolio Quick Links (2 of 12 columns) -->
        <div class="sm:col-span-1 lg:col-span-2">
          <p class="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#9fc29a]">
            {{ t.footer.ourSpirits }}
          </p>
          <ul class="space-y-2">
            <li v-for="product in products.slice(0, 6)" :key="product.id">
              <NuxtLink
                to="/products"
                class="group flex items-center justify-between text-xs text-[#c8ddc4] transition-all hover:translate-x-1 hover:text-white"
              >
                <span class="truncate font-medium">{{ product.name }}</span>
                <span class="text-[10px] text-[#71986e] opacity-0 transition-opacity group-hover:opacity-100">
                  →
                </span>
              </NuxtLink>
            </li>
          </ul>

          <div class="mt-3.5 border-t border-white/10 pt-2.5">
            <NuxtLink
              to="/products"
              class="inline-flex items-center gap-1 text-[11px] font-semibold text-[#81ab71] transition hover:text-[#c6dfbc]"
            >
              <span>{{ t.productsSec.viewAll }}</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Col 3: Exploration Links (2 of 12 columns) -->
        <div class="sm:col-span-1 lg:col-span-2">
          <p class="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#9fc29a]">
            {{ t.footer.explore }}
          </p>
          <ul class="space-y-2">
            <li v-for="link in exploreLinks.slice(0, 8)" :key="link.to">
              <NuxtLink
                :to="link.to"
                class="group flex items-center justify-between text-xs text-[#c8ddc4] transition-all hover:translate-x-1 hover:text-white"
                :active-class="link.to === '/' ? '' : 'font-semibold text-[#7fe6cf]'"
                exact-active-class="font-semibold text-[#7fe6cf]"
              >
                <span>{{ link.label }}</span>
                <span class="text-[10px] text-[#81ab71] opacity-0 transition-opacity group-hover:opacity-100">
                  ↗
                </span>
              </NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Col 4: EXPANSIVE Location Map & Visiting Hours (5 of 12 columns - Widened significantly!) -->
        <div class="sm:col-span-2 lg:col-span-5">
          <div class="flex items-center justify-between mb-3">
            <p class="text-xs font-semibold uppercase tracking-[0.2em] text-[#9fc29a]">
              Distillery Location in Addis Ababa
            </p>
            <a
              href="https://www.google.com/maps?q=9.038472991023255,38.74526287353448"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[11px] font-semibold text-[#81ab71] transition hover:text-[#c6dfbc]"
            >
              Full Screen Map ↗
            </a>
          </div>

          <!-- Widened High-Definition Map Embed Container -->
          <div
            class="relative overflow-hidden rounded-2xl border border-white/20 bg-[#143929] shadow-xl transition-all duration-300 hover:border-[#81ab71]/50"
          >
            <iframe
              title="Balezaf Alcohol Liquors Factory PLC location map"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2985.991199337305!2d38.74526287353448!3d9.038472991023255!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x164b8f59d1ba363f%3A0x65e63546f4781146!2sBalezaf%20Alcohol%20Factory%20Store!5e1!3m2!1sen!2set!4v1796388846553!5m2!1sen!2set"
              class="h-52 w-full border-0 sm:h-56"
              allowfullscreen=""
              loading="lazy"
              referrerpolicy="strict-origin-when-cross-origin"
            ></iframe>

            <!-- Quick Map Info Floating Strip -->
            <div
              class="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0d271c]/95 px-4 py-2.5 text-[11px] text-[#d8e7d4] backdrop-blur-md"
            >
              <div class="flex items-center gap-2">
                <span class="h-2 w-2 rounded-full bg-[#81ab71] animate-pulse"></span>
                <span class="font-medium text-white">Factory &amp; Bottling Plant</span>
                <span class="text-[#8daa8c]">· Addis Ababa</span>
              </div>

              <div class="text-[#a8c0a5]">
                <span>{{ displayHours }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Bar: Social, Legal & Responsible Consumption -->
      <div
        class="mt-12 flex flex-col items-center justify-between gap-6 border-t border-white/15 pt-8 sm:flex-row"
      >
        <!-- Copyright & Responsibility note -->
        <div class="space-y-1 text-center sm:text-left">
          <p class="text-xs text-[#8daa8c]">
            © 2026 {{ t.footer.rights }}
          </p>
          <p class="text-[11px] text-[#6d8a6e]">
            {{ t.footer.disclaimer }}
          </p>
        </div>

        <!-- Social Media Buttons & Admin -->
        <div class="flex items-center gap-3" aria-label="Social media channels">
          <a
            v-for="social in socialLinks"
            :key="social.name"
            :href="social.href"
            :aria-label="social.name"
            class="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#c8ddc4] transition-all hover:scale-110 hover:border-[#81ab71] hover:bg-[#81ab71] hover:text-[#0d271c]"
          >
            <svg class="h-4 w-4 fill-current" viewBox="0 0 24 24">
              <path :d="social.svg" />
            </svg>
          </a>

          <!-- Admin Portal Quick Shortcut -->
          <NuxtLink
            to="/admin"
            class="ml-2 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            title="Open Content Admin"
          >
            <span>Admin</span>
            <span aria-hidden="true">⚙</span>
          </NuxtLink>
        </div>
      </div>
    </div>
  </footer>
</template>
