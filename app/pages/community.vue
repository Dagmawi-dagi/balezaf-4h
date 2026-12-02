<script setup lang="ts">
import { computed } from 'vue'
import AmbientPattern from '~/components/AmbientPattern.vue'
import { useCommunity } from '~/composables/useCommunity'
import { useLanguage } from '~/composables/useLanguage'

const { t, isAmharic } = useLanguage()
const { stories: storyRecords } = useCommunity()

usePageSeo({
  title: 'Community & Social Responsibility | Balezaf Alcohol & Liquors Factory PLC',
  description:
    'Discover Balezaf’s community initiatives in Ethiopia: highland watershed reforestation, solar-powered clean water stations, fair-trade farming partnerships, and youth engineering apprenticeships.',
  path: '/community',
})

// Hero statistics are intentionally hard-coded; story cards come from the database.
const HERO_STATS = [
  { value: '60,000+', labelEn: 'Seedlings Planted', labelAm: 'የተተከሉ ችግኞች' },
  { value: '8,500+', labelEn: 'Clean Water Recipients', labelAm: 'ንፁህ ውሃ ተጠቃሚዎች' },
  { value: '120+', labelEn: 'Partner Farm Families', labelAm: 'አጋር አርሶ አደር ቤተሰቦች' },
  { value: '70%+', labelEn: 'Apprentice Placement', labelAm: 'ቋሚ ስራ ያገኙ ሰልጣኞች' },
]

const heroStats = computed(() =>
  HERO_STATS.map((stat) => ({
    value: stat.value,
    label: isAmharic.value ? stat.labelAm : stat.labelEn,
  }))
)

const stories = computed(() =>
  storyRecords.value.map((story) => ({
    badge: isAmharic.value ? story.badgeAm : story.badgeEn,
    location: isAmharic.value ? story.locationAm : story.locationEn,
    title: isAmharic.value ? story.titleAm : story.titleEn,
    description: isAmharic.value ? story.descriptionAm : story.descriptionEn,
    image: story.image || '/images/reforestation.webp',
    stats: (story.stats || [])
      .map((stat) => ({
        value: isAmharic.value ? stat.valueAm : stat.valueEn,
        label: isAmharic.value ? stat.labelAm : stat.labelEn,
      }))
      .filter((stat) => stat.value || stat.label),
  }))
)
</script>

<template>
  <div class="min-h-screen bg-[#fffdf9] text-[#173b2b] selection:bg-[#c6dfbc] selection:text-[#173b2b]">
    <SiteHeader />

    <main>
      <!-- Hero Section -->
      <section class="relative overflow-hidden bg-[#173b2b] px-6 py-24 text-white sm:py-32 lg:px-12">
        <AmbientPattern />

        <div class="relative mx-auto max-w-7xl">
          <div class="max-w-4xl">
            <p class="text-xs font-semibold uppercase tracking-[0.25em] text-[#b8d7af]">
              {{ t.community.eyebrow }}
            </p>
            <h1 class="mt-6 font-serif text-5xl leading-[1.08] tracking-tight sm:text-7xl">
              {{ t.community.title }}
              <em class="font-normal text-[#b8d7af]">{{ t.community.titleItalic }}</em>
            </h1>
            <p class="mt-8 max-w-2xl text-lg leading-relaxed text-[#d8e7d4] sm:text-xl">
              {{ t.community.desc }}
            </p>

            <div class="mt-10 flex flex-wrap items-center gap-4 text-xs font-semibold">
              <NuxtLink
                to="/about"
                class="rounded-full bg-[#c6dfbc] px-7 py-3.5 text-[#173b2b] shadow-sm transition hover:bg-white"
              >
                {{ t.community.ctaAbout }}
              </NuxtLink>
              <NuxtLink
                to="/contact"
                class="rounded-full border border-white/25 px-7 py-3.5 text-white backdrop-blur-xs transition hover:bg-white/10"
              >
                {{ t.community.ctaContact }}
              </NuxtLink>
            </div>
          </div>

          <div class="mt-16 grid grid-cols-2 gap-6 border-t border-white/15 pt-8 sm:grid-cols-4 lg:gap-10">
            <div v-for="stat in heroStats" :key="stat.label">
              <span class="block font-serif text-3xl font-bold text-white sm:text-4xl">{{ stat.value }}</span>
              <span class="mt-1 block text-xs uppercase tracking-wider text-[#9fc495]">{{ stat.label }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Initiative Story Cards (database-backed) -->
      <section class="border-b border-[#dce8d7] bg-[#f8faf5] px-6 py-24 sm:py-28 lg:px-12">
        <div class="mx-auto max-w-7xl">
          <div class="grid gap-10 lg:grid-cols-2">
            <div
              v-for="(story, storyIndex) in stories"
              :key="story.title + storyIndex"
              class="group flex flex-col overflow-hidden rounded-3xl border border-[#dce8d7] bg-white shadow-sm transition hover:border-[#65975d]/40 hover:shadow-xl"
            >
              <div class="relative h-72 w-full overflow-hidden bg-[#173b2b] sm:h-84">
                <img
                  :src="story.image || '/images/reforestation.webp'"
                  :alt="story.title"
                  class="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                <div class="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-3">
                  <span class="rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#173b2b] backdrop-blur-xs">
                    {{ story.badge }}
                  </span>
                  <span class="text-right text-xs font-semibold text-white/90">
                    {{ story.location }}
                  </span>
                </div>
              </div>

              <div class="flex flex-1 flex-col justify-between p-7 sm:p-9">
                <div>
                  <h2 class="font-serif text-2xl font-bold text-[#173b2b] sm:text-3xl">
                    {{ story.title }}
                  </h2>
                  <p class="mt-4 text-sm leading-relaxed text-[#55715a]">
                    {{ story.description }}
                  </p>
                </div>

                <div v-if="story.stats.length" class="mt-8 grid grid-cols-3 gap-3 border-t border-[#edf3ea] pt-6 text-center">
                  <div v-for="stat in story.stats" :key="stat.label">
                    <strong class="font-serif text-2xl font-bold text-[#285736] sm:text-3xl">{{ stat.value }}</strong>
                    <span class="mt-0.5 block text-[11px] uppercase tracking-wider text-[#718e75]">{{ stat.label }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p v-if="!stories.length" class="rounded-3xl border border-dashed border-[#cddfc9] bg-white p-10 text-center text-sm text-[#55715a]">
            Community stories are being prepared. Check back soon.
          </p>
        </div>
      </section>
    </main>

    <SiteFooter />
  </div>
</template>
