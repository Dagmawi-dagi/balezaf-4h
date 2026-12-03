<script setup lang="ts">
import { computed, ref } from 'vue'
import AmbientPattern from '~/components/AmbientPattern.vue'
import { localizeEvent, useEvents } from '~/composables/useEvents'
import { useLanguage } from '~/composables/useLanguage'

definePageMeta({
  name: 'News',
})

const { t, isAmharic } = useLanguage()

usePageSeo({
  title: 'News & Events | Balezaf Alcohol & Liquors',
  description:
    'Stories from the Balezaf distillery: Ethiopian botanicals, cocktail serve notes, hospitality culture, and upcoming tastings in Addis Ababa.',
  path: '/news',
})

interface NewsItem {
  id: string
  kind: 'News' | 'Event'
  category: string
  categoryAm?: string
  title: string
  titleAm?: string
  date: string
  image: string
  text: string
  textAm?: string
  place?: string
  fullContent?: string
  isUpcoming?: boolean
}

const fallbackImage = '/images/blog-bg.webp'

const defaultPosts: NewsItem[] = [
  {
    id: 'default-post-1',
    kind: 'News',
    category: 'MAKING BALEZAF',
    categoryAm: 'ባለዛፍን ማዘጋጀት',
    title: 'The botanicals that make our gin unmistakably Ethiopian',
    titleAm: 'ጂናችንን በማይረሳ መልኩ የኢትዮጵያ የሚያደርጉት እጽዋት',
    date: '12 April 2026',
    image: fallbackImage,
    text: 'From bright citrus to fragrant herbs, explore the local ingredients that shape our signature profile.',
    textAm: 'ከደማቅ ሲትረስ እስከ መዓዛ ያላቸው እጽዋት ድረስ፣ የእኛን ልዩ ጣዕም የሚቀርጹትን የአካባቢ ግብዓቶች ያግኙ።',
  },
  {
    id: 'default-post-2',
    kind: 'News',
    category: 'SERVE NOTES',
    categoryAm: 'የአቀራረብ ምክሮች',
    title: 'A better highball starts with patience',
    titleAm: 'የተሻለ ሃይቦል በትዕግስት ይጀምራል',
    date: '28 March 2026',
    image: '',
    text: 'A simple ritual for a fresh, balanced serve that lets every note in the bottle breathe.',
    textAm: 'በጠርሙሱ ውስጥ ያለው እያንዳንዱ መዓዛ እንዲተነፍስ የሚያደርግ ትኩስና ሚዛናዊ አቀራረብ ለማዘጋጀት ቀላል ስርዓት።',
  },
  {
    id: 'default-post-3',
    kind: 'News',
    category: 'PEOPLE & PLACE',
    categoryAm: 'ሰዎች እና ቦታ',
    title: 'Inside the new generation of Addis hospitality',
    titleAm: 'በአዲስ አበባ አዲሱ የእንግዳ ተቀባይነት ትውልድ ውስጥ',
    date: '04 February 2026',
    image: '',
    text: 'The bartenders, chefs, and hosts building a more generous drinks culture in Ethiopia.',
    textAm: 'በኢትዮጵያ የበለጠ ልግስና ያለው የመጠጥ ባህል የሚገነቡ ባርቴንደሮች፣ ሼፎች እና አስተናጋጆች።',
  },
]

function formatDate(isoString: string, amharic = false): string {
  try {
    const d = new Date(isoString)
    return d.toLocaleDateString(amharic ? 'am-ET' : 'en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return isoString
  }
}

function pickLocalized(primary?: string, fallback?: string): string {
  return primary && primary.trim() ? primary : (fallback || '')
}

function parseEventTimestamp(date?: string): number | null {
  if (!date) return null
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? null : parsed.getTime()
}

/**
 * An event counts as upcoming when its date is today or later. Unparseable
 * dates are treated as upcoming so they are never hidden by mistake.
 */
function isEventUpcoming(event: { date?: string; dateAm?: string }): boolean {
  const timestamp = parseEventTimestamp(event.date) ?? parseEventTimestamp(event.dateAm)
  if (timestamp === null) return true
  const endOfToday = new Date()
  endOfToday.setHours(23, 59, 59, 999)
  return timestamp >= endOfToday.getTime()
}

function localizeDefaultPost(post: NewsItem, amharic: boolean): NewsItem {
  return {
    ...post,
    category: amharic ? pickLocalized(post.categoryAm, post.category) : pickLocalized(post.category, post.categoryAm),
    title: amharic ? pickLocalized(post.titleAm, post.title) : pickLocalized(post.title, post.titleAm),
    text: amharic ? pickLocalized(post.textAm, post.text) : pickLocalized(post.text, post.textAm),
  }
}

const { data: rawBlogPosts } = await useAsyncData<any[]>(
  'news-blog-posts',
  async () => {
    try {
      const res: any = await $fetch('/api/blogs')
      if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
        return res.data
      }
    } catch (err) {
      console.warn('Could not fetch posts from API:', err)
    }
    return []
  },
  { default: () => [], server: true }
)

const posts = computed<NewsItem[]>(() => {
  const raw = rawBlogPosts.value || []
  const amharic = isAmharic.value

  if (!raw.length) {
    return defaultPosts.map((post) => localizeDefaultPost(post, amharic))
  }

  return raw.map((p: any) => {
    const content = amharic ? pickLocalized(p.contentAm, p.content) : pickLocalized(p.content, p.contentAm)
    const excerpt = amharic ? pickLocalized(p.excerptAm, p.excerpt) : pickLocalized(p.excerpt, p.excerptAm)
    return {
      id: p.id,
      kind: 'News' as const,
      category: (amharic ? pickLocalized(p.categoryAm, p.category) : pickLocalized(p.category, p.categoryAm)) || 'MAKING BALEZAF',
      title: amharic ? pickLocalized(p.titleAm, p.title) : pickLocalized(p.title, p.titleAm),
      date: formatDate(p.createdAt, amharic),
      image: p.imageUrl || '',
      text: excerpt || `${content.slice(0, 140)}...`,
      fullContent: content,
    }
  })
})

const { events: eventRecords, loading: eventsLoading } = useEvents()

const allEvents = computed<NewsItem[]>(() => {
  const upcomingLabel = t.value.news.kindUpcomingEvent
  const pastLabel = t.value.news.kindPastEvent

  return (eventRecords.value || [])
    .filter((event) => event.status !== 'Draft')
    .map((event) => {
      const localized = localizeEvent(event, isAmharic.value)
      const upcoming = isEventUpcoming(event)
      const rawCategory = (localized.category || '').trim()
      const usesDefaultUpcomingLabel =
        !rawCategory ||
        /^upcoming event$/i.test(rawCategory) ||
        rawCategory === upcomingLabel ||
        rawCategory === 'የሚመጣ ዝግጅት'

      return {
        id: localized.id,
        kind: 'Event' as const,
        category: usesDefaultUpcomingLabel
          ? (upcoming ? upcomingLabel : pastLabel)
          : rawCategory,
        title: localized.title,
        date: localized.date,
        image: localized.image || '',
        place: localized.place,
        text: localized.text,
        isUpcoming: upcoming,
      }
    })
})

// "Upcoming events" only lists events that have not happened yet.
const publishedEvents = computed<NewsItem[]>(() =>
  allEvents.value.filter((event) => event.isUpcoming)
)
const pastEvents = computed<NewsItem[]>(() =>
  allEvents.value.filter((event) => !event.isUpcoming)
)

const activeFilter = ref<'all' | 'news' | 'events' | 'past'>('all')

const newsFeed = computed(() => {
  if (activeFilter.value === 'news') return posts.value
  if (activeFilter.value === 'events') return publishedEvents.value
  if (activeFilter.value === 'past') return pastEvents.value
  return [...posts.value, ...allEvents.value]
})

const selectedItem = ref<NewsItem | null>(null)

function openItem(item: NewsItem) {
  selectedItem.value = item
}

function closeItem() {
  selectedItem.value = null
}

useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Balezaf news, events and tastings',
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
      <section class="relative overflow-hidden bg-[#173b2b] px-6 py-20 text-white lg:px-10 lg:py-28">
        <AmbientPattern />
        <div class="relative mx-auto max-w-7xl">
          <p class="eyebrow text-[#b8d7af]">{{ t.news.eyebrow }}</p>
          <h1 class="mt-5 max-w-3xl font-serif text-5xl leading-tight sm:text-7xl">
            {{ t.news.title }}
            <em class="font-normal text-[#b8d7af]">{{ t.news.titleItalic }}</em>
          </h1>
          <p class="mt-6 max-w-xl text-lg leading-8 text-[#d8e7d4]">
            {{ t.news.desc }}
          </p>
        </div>
      </section>

      <section class="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[#dce8d7] pb-6">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="rounded-full px-5 py-2 text-xs font-semibold transition"
              :class="activeFilter === 'all' ? 'bg-[#173b2b] text-white shadow-sm' : 'border border-[#cddfc9] bg-white text-[#355944] hover:bg-[#edf5e9]'"
              @click="activeFilter = 'all'"
            >
              {{ t.news.filterAll }} ({{ posts.length + allEvents.length }})
            </button>
            <button
              type="button"
              class="rounded-full px-5 py-2 text-xs font-semibold transition"
              :class="activeFilter === 'news' ? 'bg-[#173b2b] text-white shadow-sm' : 'border border-[#cddfc9] bg-white text-[#355944] hover:bg-[#edf5e9]'"
              @click="activeFilter = 'news'"
            >
              {{ t.news.filterStories }} ({{ posts.length }})
            </button>
            <button
              type="button"
              class="rounded-full px-5 py-2 text-xs font-semibold transition"
              :class="activeFilter === 'events' ? 'bg-[#173b2b] text-white shadow-sm' : 'border border-[#cddfc9] bg-white text-[#355944] hover:bg-[#edf5e9]'"
              @click="activeFilter = 'events'"
            >
              {{ t.news.filterEvents }} ({{ publishedEvents.length }})
            </button>
            <button
              type="button"
              class="rounded-full px-5 py-2 text-xs font-semibold transition"
              :class="activeFilter === 'past' ? 'bg-[#173b2b] text-white shadow-sm' : 'border border-[#cddfc9] bg-white text-[#355944] hover:bg-[#edf5e9]'"
              @click="activeFilter = 'past'"
            >
              {{ t.news.filterPastEvents }} ({{ pastEvents.length }})
            </button>
          </div>
        </div>

        <div v-if="eventsLoading && (activeFilter === 'events' || activeFilter === 'past')" class="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div v-for="n in 3" :key="n" class="h-96 animate-pulse rounded-3xl border border-[#dfe9da] bg-[#f3f7ef]"></div>
        </div>

        <div
          v-else-if="newsFeed.length === 0"
          class="mt-10 rounded-3xl border border-[#dfe9da] bg-[#f3f7ef] p-12 text-center"
        >
          <p class="font-serif text-2xl">{{ activeFilter === 'events' ? t.news.emptyEvents : activeFilter === 'past' ? t.news.emptyPastEvents : t.news.emptyStories }}</p>
        </div>

        <div v-else class="mt-12 grid gap-x-7 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          <article
            v-for="item in newsFeed"
            :key="`${item.kind}-${item.id}`"
            class="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#dfe9da] bg-[#f1f6ee] transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(23,59,43,0.1)]"
          >
            <div
              class="relative flex h-52 w-full items-end bg-gradient-to-br from-[#dcebd7] via-[#93b889] to-[#35653c] bg-cover bg-center p-6"
              :style="{ backgroundImage: `url(${item.image || fallbackImage})` }"
            >
              <div class="flex items-center gap-2">
                <span class="rounded-full bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-[.18em] text-[#173b2b]">
                  {{ item.kind === 'Event' ? t.news.kindEvent : t.news.kindNews }}
                </span>
                <span class="rounded-full bg-[#173b2b]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[.14em] text-[#c6dfbc] backdrop-blur-xs">
                  {{ item.category }}
                </span>
              </div>
            </div>

            <div class="flex flex-1 flex-col p-6">
              <p class="text-xs font-bold uppercase tracking-[.16em] text-[#65975d]">{{ item.date }}</p>
              <h2 class="mt-2 font-serif text-2xl leading-tight sm:text-3xl">{{ item.title }}</h2>
              <p v-if="item.kind === 'Event' && item.place" class="mt-3 flex items-start gap-2 text-sm font-semibold text-[#496a51]">
                <svg aria-hidden="true" class="mt-0.5 h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z" />
                  <circle cx="12" cy="9" r="2.2" />
                </svg>
                {{ item.place }}
              </p>
              <p class="mt-4 leading-7 text-[#66816b]">{{ item.text }}</p>

              <div class="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                <button
                  class="text-left text-sm font-semibold text-[#4f8a56] transition-colors hover:text-[#173b2b]"
                  type="button"
                  @click="openItem(item)"
                >
                  {{ t.news.readMore }} <span aria-hidden="true">→</span>
                </button>
                <NuxtLink
                  v-if="item.kind === 'Event'"
                  :to="`/contact?event=${encodeURIComponent(item.title)}`"
                  class="rounded-full bg-[#173b2b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#245240]"
                >
                  {{ t.news.reserve }} ↗
                </NuxtLink>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section class="border-t border-[#dfe9da] bg-[#edf5e9] px-6 py-16 lg:px-10">
        <div class="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p class="eyebrow">{{ t.news.hostEyebrow }}</p>
            <h2 class="mt-3 max-w-xl font-serif text-3xl leading-tight sm:text-4xl">
              {{ t.news.hostTitle }}
            </h2>
          </div>
          <NuxtLink
            to="/contact"
            class="shrink-0 rounded-full bg-[#173b2b] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#245240]"
          >
            {{ t.news.hostCta }} ↗
          </NuxtLink>
        </div>
      </section>
    </main>

    <SiteFooter />

    <div
      v-if="selectedItem"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-[#173b2b]/70 p-4"
      role="presentation"
      @click.self="closeItem"
    >
      <article
        class="blog-modal-scroll relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-[#fffdf9] text-[#173b2b] shadow-2xl"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="`news-${selectedItem.id}`"
      >
        <button
          class="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-[#e8f0e4] text-xl text-[#173b2b]"
          type="button"
          :aria-label="t.news.closeStory"
          @click="closeItem"
        >
          ×
        </button>
        <div
          class="h-48 bg-gradient-to-br from-[#dcebd7] via-[#93b889] to-[#35653c] bg-cover bg-center sm:h-60"
          :style="{ backgroundImage: `url(${selectedItem.image || fallbackImage})` }"
          role="img"
          :aria-label="`${selectedItem.title} image`"
        />
        <div class="p-7 sm:p-10">
          <div class="flex flex-wrap items-center gap-3 pr-12">
            <span class="rounded-full bg-[#dcebd7] px-3 py-1 text-[10px] font-bold uppercase tracking-[.18em] text-[#35653c]">
              {{ selectedItem.kind === 'Event' ? t.news.kindEvent : t.news.kindNews }}
            </span>
            <span class="eyebrow">{{ selectedItem.category }}</span>
          </div>
          <h2 :id="`news-${selectedItem.id}`" class="mt-5 pr-8 font-serif text-4xl leading-tight sm:text-5xl">
            {{ selectedItem.title }}
          </h2>
          <p class="mt-5 text-sm text-[#779277]">{{ selectedItem.date }}</p>
          <p v-if="selectedItem.kind === 'Event' && selectedItem.place" class="mt-3 text-sm font-semibold text-[#496a51]">
            {{ selectedItem.place }}
          </p>
          <div class="mt-8 space-y-5 text-lg leading-8 text-[#496a51]">
            <p v-if="selectedItem.fullContent" class="whitespace-pre-line">{{ selectedItem.fullContent }}</p>
            <p v-else>{{ selectedItem.text }}</p>
            <p>{{ t.news.articleNote }}</p>
          </div>
          <div v-if="selectedItem.kind === 'Event'" class="mt-8">
            <NuxtLink
              :to="`/contact?event=${encodeURIComponent(selectedItem.title)}`"
              class="inline-flex rounded-full bg-[#173b2b] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#245240]"
            >
              {{ t.news.reserve }} ↗
            </NuxtLink>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>
