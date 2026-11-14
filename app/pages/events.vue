<script setup lang="ts">
import { computed } from 'vue'
import { useEvents } from '~/composables/useEvents'
import { useLanguage } from '~/composables/useLanguage'

const { t } = useLanguage()
const { events, loading } = useEvents()

const publishedEvents = computed(() =>
  (events.value || []).filter((event) => event.status !== 'Draft')
)

usePageSeo({
  title: 'Events & Tastings | Balezaf Alcohol & Liquors',
  description:
    'Join Balezaf tastings, distillery workshops, and cultural events in Addis Ababa. Meet our makers and discover modern Ethiopian spirits.',
  path: '/events',
})

useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Balezaf events and tastings',
        itemListElement: publishedEvents.value.map((event, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Event',
            name: event.title,
            startDate: event.date,
            location: {
              '@type': 'Place',
              name: event.place,
              address: 'Addis Ababa, Ethiopia',
            },
            description: event.text,
            eventStatus: 'https://schema.org/EventScheduled',
            organizer: {
              '@type': 'Organization',
              name: 'Balezaf Alcohol & Liquors Factory PLC',
            },
          },
        })),
      }),
    },
  ],
})
</script>

<template>
  <div class="min-h-screen bg-[#fffdf9] text-[#173b2b]">
    <SiteHeader />

    <main>
      <section class="bg-[#173b2b] px-6 py-20 text-white lg:px-10 lg:py-28">
        <div class="mx-auto max-w-7xl">
          <p class="eyebrow text-[#b8d7af]">{{ t.events.eyebrow }}</p>
          <h1 class="mt-5 max-w-3xl font-serif text-5xl leading-tight sm:text-7xl">
            {{ t.events.title }}
            <em class="font-normal text-[#b8d7af]">{{ t.events.titleItalic }}</em>
          </h1>
          <p class="mt-6 max-w-xl text-lg leading-8 text-[#d8e7d4]">
            {{ t.events.desc }}
          </p>
        </div>
      </section>

      <section class="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="eyebrow">{{ t.events.upcoming }}</p>
            <h2 class="mt-3 font-serif text-3xl sm:text-4xl">{{ t.events.calendar }}</h2>
          </div>
          <NuxtLink
            to="/blog"
            class="rounded-full border border-[#cddfc9] px-5 py-2.5 text-sm font-semibold text-[#173b2b] transition hover:bg-[#edf5e9]"
          >
            {{ t.events.viewJournal }} ↗
          </NuxtLink>
        </div>

        <div v-if="loading" class="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="n in 3"
            :key="n"
            class="h-96 animate-pulse rounded-3xl border border-[#dfe9da] bg-[#f3f7ef]"
          ></div>
        </div>

        <div
          v-else-if="publishedEvents.length === 0"
          class="mt-10 rounded-3xl border border-[#dfe9da] bg-[#f3f7ef] p-12 text-center"
        >
          <p class="font-serif text-2xl">{{ t.events.empty }}</p>
          <p class="mt-3 text-sm text-[#66816b]">{{ t.events.emptyHint }}</p>
        </div>

        <div v-else class="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <article
            v-for="event in publishedEvents"
            :key="event.id"
            class="group overflow-hidden rounded-3xl border border-[#dfe9da] bg-[#f3f7ef] transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(23,59,43,0.1)]"
          >
            <div class="relative h-52 overflow-hidden bg-[#173b2b]">
              <img
                v-if="event.image"
                :src="event.image"
                :alt="event.title"
                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                loading="lazy"
                decoding="async"
              />
              <div
                v-else
                class="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#35653c,#173b2b_65%)]"
              >
                <span class="font-serif text-5xl text-[#b8d7af]/60">B</span>
              </div>
              <span
                class="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#173b2b] backdrop-blur"
              >
                {{ event.category }}
              </span>
            </div>

            <div class="p-7">
              <p class="text-xs font-bold tracking-[.18em] text-[#65975d]">{{ event.date }}</p>
              <h2 class="mt-4 font-serif text-3xl leading-tight">{{ event.title }}</h2>
              <p class="mt-3 flex items-start gap-2 text-sm font-semibold text-[#496a51]">
                <svg
                  aria-hidden="true"
                  class="mt-0.5 h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z" />
                  <circle cx="12" cy="9" r="2.2" />
                </svg>
                {{ event.place }}
              </p>
              <p class="mt-5 leading-7 text-[#66816b]">{{ event.text }}</p>
              <NuxtLink
                :to="`/contact?event=${encodeURIComponent(event.title)}`"
                class="mt-7 inline-flex rounded-full bg-[#173b2b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#245240]"
              >
                {{ t.events.reserve }} ↗
              </NuxtLink>
            </div>
          </article>
        </div>
      </section>

      <section class="border-t border-[#dfe9da] bg-[#edf5e9] px-6 py-16 lg:px-10">
        <div class="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p class="eyebrow">{{ t.events.hostEyebrow }}</p>
            <h2 class="mt-3 max-w-xl font-serif text-3xl leading-tight sm:text-4xl">
              {{ t.events.hostTitle }}
            </h2>
          </div>
          <NuxtLink
            to="/contact"
            class="shrink-0 rounded-full bg-[#173b2b] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#245240]"
          >
            {{ t.events.hostCta }} ↗
          </NuxtLink>
        </div>
      </section>
    </main>

    <SiteFooter />
  </div>
</template>
