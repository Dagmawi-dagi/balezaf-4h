<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import AmbientPattern from '~/components/AmbientPattern.vue'
import HeroBottleArc from '~/components/HeroBottleArc.vue'
import ProductDetailModal, { type ProductDetail } from '~/components/ProductDetailModal.vue'
import { useLanguage } from '~/composables/useLanguage'
import { localizeProduct, resolveBottleImage, useProducts } from '~/composables/useProducts'
import { formatTelHref, useSiteSettings } from '~/composables/useSiteSettings'
import { useTestimonials } from '~/composables/useTestimonials'

const { t, isAmharic } = useLanguage()
const { topProducts: rawTopProducts } = useProducts()
const topProducts = computed(() =>
  rawTopProducts.value.map((product) => localizeProduct(product, isAmharic.value))
)
const { customerTestimonials: rawTestimonials } = useTestimonials()
const { contactSettings } = useSiteSettings()

const displayLocation = computed(() =>
  isAmharic.value
    ? contactSettings.value.addressAm || t.value.contact.location
    : contactSettings.value.address || t.value.contact.location
)

useHead({
  link: [
    {
      rel: 'preload',
      as: 'image',
      href: resolveBottleImage('gin'),
      fetchpriority: 'high',
    } as any,
  ],
})

usePageSeo({
  title: 'Balezaf Alcohol & Liquors Factory PLC | Ethiopian Craft Spirits',
  description:
    'Discover Balezaf gins, vodkas, ouzo, zebib, and fruit liqueurs distilled with Ethiopian botanicals in Addis Ababa. Wholesale and distribution inquiries welcome.',
  path: '/',
})

// Modal state
const isModalOpen = ref(false)
const selectedProduct = ref<ProductDetail | null>(null)

function openProductModal(product: ProductDetail) {
  selectedProduct.value = product
  isModalOpen.value = true
}

function closeProductModal() {
  isModalOpen.value = false
  selectedProduct.value = null
}

// 5 Heritage Milestones with responsive column configuration
const milestones = computed(() => [
  {
    value: '10',
    label: t.value.milestones.spirits,
    desc: t.value.milestones.spiritsDesc,
    mobileSpan: 'col-span-1',
    tabletSpan: 'sm:col-span-2',
    iconType: 'bottle',
  },
  {
    value: '80+',
    label: t.value.milestones.team,
    desc: t.value.milestones.teamDesc,
    mobileSpan: 'col-span-1',
    tabletSpan: 'sm:col-span-2',
    iconType: 'team',
  },
  {
    value: '2012',
    label: t.value.milestones.modernPlant,
    desc: t.value.milestones.modernPlantDesc,
    mobileSpan: 'col-span-1',
    tabletSpan: 'sm:col-span-2',
    iconType: 'plant',
  },
  {
    value: '2',
    label: t.value.milestones.warehouses,
    desc: t.value.milestones.warehousesDesc,
    mobileSpan: 'col-span-1',
    tabletSpan: 'sm:col-span-3',
    iconType: 'warehouse',
  },
  {
    value: '1',
    label: t.value.milestones.campus,
    desc: t.value.milestones.campusDesc,
    mobileSpan: 'col-span-2',
    tabletSpan: 'sm:col-span-3',
    iconType: 'factory',
  },
])

// Customer & Hospitality Partner Testimonials
const customerTestimonials = computed(() => {
  return rawTestimonials.value.map((item) => ({
    ...item,
    displayQuote: (isAmharic.value && item.quoteAm) ? item.quoteAm : item.quote,
    displayTitle: (isAmharic.value && item.titleAm) ? item.titleAm : item.title,
    displayEstablishment: (isAmharic.value && item.establishmentAm) ? item.establishmentAm : item.establishment,
    badge: item.badge || t.value.testimonials.badgePartner,
    initials: item.initials || (item.author ? item.author.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() : 'CP'),
  }))
})

const partnerMetrics = computed(() => [
  { value: '450+', label: t.value.testimonials.statsVenues, desc: isAmharic.value ? 'በሀገር አቀፍ ደረጃ ባለዛፍን የሚያቀርቡ ሆቴሎችና ላውንጆች' : 'Hotels, bars, and resorts serving Balezaf nationwide' },
  { value: '4.9 / 5', label: t.value.testimonials.statsRating, desc: isAmharic.value ? 'በታዋቂ ቀማሚዎችና ሆቴሎች የተሰጠ ከፍተኛ ደረጃ' : 'Across blind sommelier panels and bar managers' },
  { value: '99.8%', label: t.value.testimonials.statsFulfillment, desc: isAmharic.value ? 'ለጅምላ ትዕዛዞች በሰዓቱ የማድረስ ትክክለኛነት' : 'Fulfillment accuracy across regional wholesale orders' },
  { value: '100%', label: t.value.testimonials.statsTerroir, desc: isAmharic.value ? 'የሀገር ውስጥ ምርጥ እህሎችና የተፈጥሮ እጽዋት' : 'Locally sourced grains and wild mountain botanicals' },
])

const inquirySent = ref(false)
const inquirySending = ref(false)
const inquiry = reactive({ name: '', email: '', message: '' })

const submitInquiry = async () => {
  if (inquirySending.value) return
  inquirySending.value = true
  try {
    await $fetch('/api/inquiries', {
      method: 'POST',
      body: {
        name: inquiry.name,
        email: inquiry.email,
        message: inquiry.message,
        source: 'HOME',
      },
    })
    inquirySent.value = true
    frontEndErrorFeedback().success(t.value.contact.successMsg)
    inquiry.name = ''
    inquiry.email = ''
    inquiry.message = ''
  } catch (error) {
    frontEndErrorFeedback().err(error)
  } finally {
    inquirySending.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#fffdf9] text-[#173b2b]">
    <SiteHeader />

    <main id="top">
      <!-- Hero Section with Compact Viewport Fit -->
      <section class="relative overflow-hidden bg-[#173b2b] text-white">
        <div
          class="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(129,171,113,.35),transparent_35%),linear-gradient(115deg,#123927_0%,#173b2b_56%,#467b55_100%)]"
        ></div>
        <AmbientPattern />

        <div
          class="relative mx-auto grid max-w-7xl items-center gap-8 px-6 py-8 sm:py-10 lg:grid-cols-[1fr_1fr] lg:gap-10 lg:px-10 lg:py-12"
        >
          <!-- Left: Hero Headline & Description -->
          <div class="max-w-xl">
            <p
              class="mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-[#c9e6c1]"
            >
              {{ t.hero.badge }}
            </p>

            <h1 class="font-serif text-4xl leading-[1.06] tracking-[-.03em] sm:text-5xl lg:text-6xl">
              {{ t.hero.titlePart1 }} <em class="font-normal text-[#b8d7af]">{{ t.hero.titleItalic }}</em>
            </h1>

            <p class="mt-3.5 max-w-lg text-sm leading-relaxed text-[#d8e7d4] sm:text-base">
              {{ t.hero.desc }}
            </p>

            <div class="mt-6 flex flex-wrap items-center gap-3">
              <NuxtLink
                to="/order"
                class="rounded-full bg-[#c6dfbc] px-6 py-2.5 text-xs font-semibold text-[#173b2b] shadow-md transition-all hover:bg-white"
              >
                {{ t.hero.orderBtn }}
              </NuxtLink>

              <NuxtLink
                to="/products"
                class="rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20"
              >
                {{ t.hero.exploreBtn }}
              </NuxtLink>
            </div>

            <!-- Highlights counter -->
            <div
              class="mt-7 flex items-center gap-6 border-t border-white/15 pt-4 text-xs text-[#c9e6c1]"
            >
              <div>
                <strong class="block font-serif text-xl text-white">10</strong>
                <span>{{ isAmharic ? 'ልዩ መጠጦች' : 'Distinct Spirits' }}</span>
              </div>
              <div class="h-7 w-px bg-white/20"></div>
              <div>
                <strong class="block font-serif text-xl text-white">1996</strong>
                <span>{{ isAmharic ? 'የፋብሪካው ቅርስ' : 'Distillery Heritage' }}</span>
              </div>
              <div class="h-7 w-px bg-white/20"></div>
              <div>
                <strong class="block font-serif text-xl text-white">100%</strong>
                <span>{{ isAmharic ? 'የኢትዮጵያ ስራ' : 'Ethiopian Made' }}</span>
              </div>
            </div>
          </div>

          <!-- Right: Interactive 3D Arc Bottle Carousel (Fits completely above the fold) -->
          <div class="w-full">
            <HeroBottleArc />
          </div>
        </div>
      </section>

      <!-- Story / Heritage Milestones Section (Responsive Grid for all screen sizes) -->
      <section id="story" class="mx-auto block w-full max-w-7xl px-5 pb-20 pt-16 sm:px-6 lg:px-10 lg:pb-28">
        <div class="text-center">
          <p class="eyebrow">{{ isAmharic ? 'ታሪካችን' : 'Our heritage' }}</p>
          <h2 class="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
            {{ t.milestones.title }}
          </h2>
          <p class="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#54715a]">
            {{ isAmharic ? 'ከእያንዳንዱ ጠብታ ጀርባ ያለ የብዙ ዓመታት ጥበብና ዘመናዊ ቴክኖሎጂ' : 'Decades of craftsmanship and dedicated infrastructure behind every bottle.' }}
          </p>
        </div>

        <!-- Fully Responsive Cards Grid -->
        <div
          class="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-6 sm:gap-5 lg:grid-cols-5 lg:gap-6"
        >
          <div
            v-for="item in milestones"
            :key="item.label"
            class="group flex flex-col items-center justify-between rounded-2xl border border-[#dce8d7] bg-white p-5 text-center shadow-[0_4px_16px_rgba(23,59,43,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#65975d]/50 hover:shadow-[0_12px_28px_rgba(23,59,43,0.08)] sm:p-6"
            :class="[item.mobileSpan, item.tabletSpan, 'lg:col-span-1']"
          >
            <!-- Card Header: Icon in soft circle badge -->
            <div class="flex flex-col items-center">
              <div
                class="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf5e9] text-[#3e7647] transition-colors group-hover:bg-[#3e7647] group-hover:text-white"
              >
                <!-- Bottle icon -->
                <svg
                  v-if="item.iconType === 'bottle'"
                  class="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path d="M6 3h12v18H6z" />
                  <path d="M9 7h6M9 11h6M9 15h6M9 19h3" />
                </svg>

                <!-- Team icon -->
                <svg
                  v-else-if="item.iconType === 'team'"
                  class="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <circle cx="8" cy="8" r="3" />
                  <circle cx="16" cy="8" r="3" />
                  <path d="M3 20c.6-3.3 2.2-5 5-5s4.4 1.7 5 5M11 20c.6-3.3 2.2-5 5-5s4.4 1.7 5 5" />
                </svg>

                <!-- Modern Plant icon -->
                <svg
                  v-else-if="item.iconType === 'plant'"
                  class="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path d="M4 20V6l8-3 8 3v14" />
                  <path d="M8 20v-5h8v5M8 9h.01M12 9h.01M16 9h.01" />
                </svg>

                <!-- Warehouse icon -->
                <svg
                  v-else-if="item.iconType === 'warehouse'"
                  class="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path d="M3 21V9l9-5 9 5v12" />
                  <path d="M7 21v-7h10v7M7 10h10M10 17h4" />
                </svg>

                <!-- Factory / Production icon -->
                <svg
                  v-else
                  class="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path d="M3 20h18M5 20V9l4-4 4 4v11M13 20v-7l3-3 3 3v7" />
                  <path d="M8 12h2M8 16h2M16 14h.01M19 14h.01" />
                </svg>
              </div>

              <!-- Metric Stat Number -->
              <strong class="mt-3.5 block font-serif text-3xl font-bold tracking-tight text-[#173b2b] sm:text-4xl">
                {{ item.value }}
              </strong>

              <!-- Metric Label -->
              <span class="mt-1 block text-xs font-semibold uppercase tracking-wider text-[#66816b]">
                {{ item.label }}
              </span>
            </div>

            <!-- Card Description -->
            <p class="mt-2 text-xs leading-relaxed text-[#355944]">
              {{ item.desc }}
            </p>
          </div>
        </div>
      </section>

      <!-- Products Collection Section: Top 3 Most Popular Flagships -->
      <section id="products" class="relative overflow-hidden bg-[#173b2b] px-6 py-20 text-white lg:px-10 lg:py-24">
        <AmbientPattern />
        <div class="relative mx-auto max-w-7xl">
          <div class="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p class="eyebrow text-[#b8d7af]">{{ t.productsSec.eyebrow }}</p>
              <h2 class="mt-3 font-serif text-3xl sm:text-4xl lg:text-5xl">
                {{ t.productsSec.title }} <em class="font-normal text-[#b8d7af]">{{ t.productsSec.titleItalic }}</em>
              </h2>
              <p class="mt-2 text-sm text-[#c9dec8]">
                {{ t.productsSec.subtitle }}
              </p>
            </div>
            <NuxtLink
              to="/products"
              class="rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold transition hover:bg-white hover:text-[#173b2b]"
            >
              {{ t.productsSec.viewAll }}
            </NuxtLink>
          </div>

          <!-- Exactly 3 Balanced Product Cards with Clickable Modal Trigger -->
          <div class="mt-10 grid gap-5 sm:grid-cols-2 md:grid-cols-3 sm:gap-6 lg:gap-8">
            <article
              v-for="product in topProducts"
              :key="product.name"
              class="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#1d4533] p-5 transition duration-300 hover:-translate-y-1.5 hover:border-[#81ab71]/50 hover:shadow-2xl sm:rounded-3xl sm:p-6 lg:p-7"
              @click="openProductModal(product)"
            >
              <div class="flex items-center justify-between">
                <span class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold sm:px-3 sm:py-1 sm:text-xs" :class="product.badge">
                  {{ product.category }}
                </span>
                <span class="text-xs font-medium text-[#c9e6c1]">{{ product.abv }}</span>
              </div>

              <!-- Product Bottle Image Showcase -->
              <div class="relative my-4 flex h-52 items-center justify-center sm:my-6 sm:h-60 lg:h-64">
                <div
                  class="absolute h-36 w-36 rounded-full bg-white/5 blur-2xl transition-all group-hover:scale-125 group-hover:bg-[#81ab71]/20 sm:h-40 sm:w-40"
                ></div>
                <img
                  :src="product.image"
                  :alt="product.name"
                  width="155"
                  height="488"
                  class="relative z-10 h-48 w-auto max-w-[125px] object-contain drop-shadow-2xl transition duration-500 group-hover:scale-105 sm:h-56 sm:max-w-[145px] lg:h-60 lg:max-w-[155px]"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              <div>
                <div class="flex items-center justify-between">
                  <h3 class="font-serif text-xl font-semibold text-white sm:text-2xl">{{ product.name }}</h3>
                  <span
                    class="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#c9e6c1] opacity-0 transition duration-300 group-hover:opacity-100"
                  >
                    {{ t.productsSec.viewSpecs }}
                  </span>
                </div>
                <p class="mt-1.5 text-xs leading-relaxed text-[#c9dec8] sm:text-sm">{{ product.note }}</p>

                <div class="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 sm:mt-6 sm:pt-4">
                  <NuxtLink
                    :to="`/order?product=${encodeURIComponent(product.name)}`"
                    class="text-xs font-semibold text-[#c6dfbc] transition hover:text-white"
                    @click.stop
                  >
                    {{ t.productsSec.orderBottle }}
                  </NuxtLink>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 text-xs text-[#a2c29f] transition hover:text-white"
                    @click.stop="openProductModal(product)"
                  >
                    <span>{{ t.productsSec.fullNotes }}</span>
                    <span aria-hidden="true">↗</span>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- Customer & Hospitality Partner Testimonials Section -->
      <section class="border-y border-[#dce8d7] bg-[#f8faf5] px-6 py-20 lg:px-10 lg:py-28">
        <div class="mx-auto max-w-7xl">
          <div class="max-w-3xl">
            <p class="eyebrow text-[#65975d]">{{ t.testimonials.eyebrow }}</p>
            <h2 class="mt-4 font-serif text-3xl sm:text-4xl lg:text-5xl text-[#173b2b]">
              {{ t.testimonials.title }} <em class="font-normal text-[#65975d]">{{ t.testimonials.titleItalic }}</em>
            </h2>
            <p class="mt-4 text-sm sm:text-base leading-relaxed text-[#43654e]">
              {{ t.testimonials.desc }}
            </p>
          </div>

          <!-- Testimonial Cards Grid -->
          <div class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="item in customerTestimonials"
              :key="item.author"
              class="flex flex-col justify-between rounded-3xl border border-[#dfe9da] bg-white p-7 sm:p-8 shadow-xs transition hover:shadow-xl hover:border-[#65975d]/40"
            >
              <div>
                <!-- Rating Stars & Badge -->
                <div class="flex items-center justify-between">
                  <div class="flex text-amber-500 text-sm tracking-wider" :aria-label="`${item.rating || 5} out of 5 stars`">
                    {{ '★'.repeat(Math.min(Math.max(item.rating || 5, 1), 5)) }}
                  </div>
                  <span class="rounded-full bg-[#edf5e9] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#285736]">
                    {{ item.badge }}
                  </span>
                </div>

                <!-- Quote text -->
                <blockquote class="mt-5 font-serif text-base italic leading-relaxed text-[#173b2b]">
                  “{{ item.displayQuote || item.quote }}”
                </blockquote>
              </div>

              <!-- Author Info -->
              <div class="mt-8 flex items-center gap-3.5 border-t border-[#edf3ea] pt-5">
                <img
                  v-if="item.avatar"
                  :src="item.avatar"
                  :alt="item.author"
                  width="44"
                  height="44"
                  class="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-[#dfe9da]"
                  loading="lazy"
                  decoding="async"
                />
                <div
                  v-else
                  class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#173b2b] text-xs font-bold text-[#c6dfbc]"
                >
                  {{ item.initials }}
                </div>
                <div>
                  <h4 class="text-sm font-bold text-[#173b2b]">{{ item.author }}</h4>
                  <p class="text-xs text-[#527359]">{{ item.displayTitle || item.title }}</p>
                  <p class="text-[11px] font-semibold text-[#718e75]">{{ item.displayEstablishment || item.establishment }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Bottom Trust & Distribution Metrics -->
          <div class="mt-12 grid grid-cols-2 gap-4 rounded-3xl border border-[#dce8d7] bg-white p-6 sm:grid-cols-4 sm:p-8">
            <div
              v-for="m in partnerMetrics"
              :key="m.label"
              class="text-center"
            >
              <strong class="font-serif text-2xl sm:text-3xl font-bold text-[#285736]">{{ m.value }}</strong>
              <span class="mt-1 block text-xs font-bold uppercase tracking-wider text-[#173b2b]">{{ m.label }}</span>
              <p class="mt-1 text-[11px] text-[#6b8970] hidden sm:block">{{ m.desc }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Inquiry / Contact Section -->
      <section
        id="contact"
        class="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-[.9fr_1.1fr] lg:px-10 lg:py-28"
      >
        <div>
          <p class="eyebrow">{{ t.contact.eyebrow }}</p>
          <h2 class="mt-4 max-w-md font-serif text-3xl leading-tight sm:text-4xl lg:text-5xl">
            {{ t.contact.title }} <em class="text-[#65975d]">{{ t.contact.titleItalic }}</em>
          </h2>
          <p class="mt-4 max-w-md text-sm leading-relaxed text-[#66816b] sm:text-base">
            {{ t.contact.desc }}
          </p>

          <div class="mt-8 space-y-3 text-sm text-[#355944]">
            <p class="flex items-center gap-3">
              <span class="text-[#65975d]">✦</span> {{ displayLocation }}
            </p>
            <p class="flex items-center gap-3">
              <span class="text-[#65975d]">✦</span>
              <a :href="formatTelHref(contactSettings.primaryPhone)" class="transition hover:text-[#173b2b] hover:underline">{{ contactSettings.primaryPhone }}</a>
              <template v-if="contactSettings.secondaryPhone">
                <span class="text-[#9bb89d]">/</span>
                <a :href="formatTelHref(contactSettings.secondaryPhone)" class="transition hover:text-[#173b2b] hover:underline">{{ contactSettings.secondaryPhone }}</a>
              </template>
            </p>
            <p class="flex items-center gap-3">
              <span class="text-[#65975d]">✦</span>
              <a :href="`mailto:${contactSettings.email}`" class="transition hover:text-[#173b2b] hover:underline">{{ contactSettings.email }}</a>
            </p>
          </div>
        </div>

        <div class="rounded-3xl border border-[#dce8d7] bg-[#f1f6ed] p-7 sm:p-10 shadow-sm">
          <div
            v-if="inquirySent"
            class="mb-6 rounded-xl border border-[#b8d7af] bg-white p-4 text-sm text-[#35653c]"
          >
            Thanks — your inquiry has been received. We&apos;ll be in touch shortly.
          </div>

          <form class="space-y-4" @submit.prevent="submitInquiry">
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-[#355944]">Name</span>
                <input
                  v-model.trim="inquiry.name"
                  name="name"
                  autocomplete="name"
                  required
                  placeholder="Your name"
                  class="w-full rounded-xl border border-[#cddfc9] bg-white px-4 py-2.5 text-sm text-[#173b2b] outline-none transition focus:border-[#65975d] focus:ring-2 focus:ring-[#65975d]/20"
                />
              </label>
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-[#355944]">Email</span>
                <input
                  v-model.trim="inquiry.email"
                  type="email"
                  name="email"
                  autocomplete="email"
                  required
                  placeholder="you@company.com"
                  class="w-full rounded-xl border border-[#cddfc9] bg-white px-4 py-2.5 text-sm text-[#173b2b] outline-none transition focus:border-[#65975d] focus:ring-2 focus:ring-[#65975d]/20"
                />
              </label>
            </div>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-[#355944]">How can we help?</span>
              <textarea
                v-model.trim="inquiry.message"
                name="message"
                required
                rows="4"
                placeholder="Tell us about your order or partnership"
                class="w-full resize-y rounded-xl border border-[#cddfc9] bg-white px-4 py-2.5 text-sm text-[#173b2b] outline-none transition focus:border-[#65975d] focus:ring-2 focus:ring-[#65975d]/20"
              ></textarea>
            </label>
            <button
              type="submit"
              :disabled="inquirySending"
              class="inline-flex items-center justify-center rounded-full bg-[#173b2b] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2a5a41] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ inquirySending ? 'Sending…' : 'Send inquiry ↗' }}
            </button>
          </form>
        </div>
      </section>
    </main>

    <!-- Product Detail Modal -->
    <ProductDetailModal
      :is-open="isModalOpen"
      :product="selectedProduct"
      @close="closeProductModal"
    />

    <SiteFooter />
  </div>
</template>
