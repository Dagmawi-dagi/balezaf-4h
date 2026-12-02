<script setup lang="ts">
import { computed, ref } from 'vue'
import AmbientPattern from '~/components/AmbientPattern.vue'
import { useLanguage } from '~/composables/useLanguage'
import { useTestimonials } from '~/composables/useTestimonials'

const { t, isAmharic } = useLanguage()
const { employeeTestimonials: staffTeam } = useTestimonials()

usePageSeo({
  title: 'About Balezaf Biherawi | Modern Distillation & Ethiopian Craft',
  description:
    'Discover Balezaf Biherawi Alcohol & Liquor Factory: modern beverage engineering, sustainable distillation, Ethiopian highland botanicals, and world-class spirits manufacturing.',
  path: '/about',
})

// Interactive Manufacturing Lifecycle Stages (from localized bundle so Admin can edit too)
const activeProcessStep = ref(0)
const lifecycle = computed(() => t.value.about.lifecycle)
const processSteps = computed(() => lifecycle.value?.stages || [])
const currentStage = computed(() => processSteps.value[activeProcessStep.value] || processSteps.value[0])

// Interactive Objective, Vision, Purpose Tabs (same interactive layout as Manufacturing Lifecycle)
const activePillarIdx = ref(0)
const pillarsSection = computed(() => t.value.about.pillars)
const pillarItems = computed(() => pillarsSection.value?.items || [])
const currentPillar = computed(() => pillarItems.value[activePillarIdx.value] || pillarItems.value[0])

// Timeline Milestones
const milestones = computed(() =>
  isAmharic.value
    ? [
        {
          year: '2012',
          title: 'መመስረት እና የፋብሪካው ጅማሮ',
          description: 'ባለዛፍ ብሔራዊ አልኮልና መጠጥ ፋብሪካ በአዲስ አበባ ዘመናዊ የማምረቻ ማዕከሉን በመመስረት በኢትዮጵያ የላቀ የማጣራት ቴክኖሎጂን አስጀመረ።',
        },
        {
          year: '2016',
          title: 'የማሸጊያ አውቶሜሽን እና የመጋዘን ማስፋፊያ',
          description: 'ፈጣን አውቶማቲክ የአውሮፓ የማሸጊያ መስመር ተተከለ፤ የክልል ፍላጎትን ለማሟላትም ሁለተኛ የሙቀት መቆጣጠሪያ ያለው መጋዘን ተከፈተ።',
        },
        {
          year: '2020',
          title: 'የባለዛፍ ልዩ መጠጦች መጀመር',
          description: 'ዋና ቀማሚዎቻችን የኢትዮጵያ እጽዋትን ከዘመናዊ ጥበብ ጋር ያዋሃዱትን ድራይ ጂን፣ ፕሪሚየም ቮድካ እና ዘቢብ ለገበያ አቀረቡ።',
        },
        {
          year: '2024',
          title: 'ዘላቂ የውሃ ቁጠባ እና አረንጓዴ ፕሮጀክት',
          description: 'የንፁህ ውሃ ፍጆታን በ65% የሚቀንስ ዝግ የውሃ መልሶ መጠቀሚያ ስርዓት በመትከል የተረፈ-ምርትን ወደ ተፈጥሮ ማዳበሪያ መቀየር ተጀመረ።',
        },
        {
          year: 'አሁን',
          title: 'ሀገር አቀፍ ስርጭት እና የላቀ ጥራት',
          description: 'በየቀኑ ከ10 በላይ ልዩ መጠጦችን በማምረት የኢትዮጵያን ታላላቅ ሆቴሎች፣ ላውንጆች እና የችርቻሮ መደብሮች በከፍተኛ ጥራት እናቀርባለን።',
        },
      ]
    : [
        {
          year: '2012',
          title: 'Foundation & Commissioning',
          description: 'Balezaf Biherawi Alcohol & Liquor Factory establishes its manufacturing campus in Addis Ababa, pioneering modern commercial distillation infrastructure in Ethiopia.',
        },
        {
          year: '2016',
          title: 'Bottling Automation & Warehouse Expansion',
          description: 'Installed high-speed automated European bottling and capping equipment and opened a second temperature-regulated warehouse to support growing regional demand.',
        },
        {
          year: '2020',
          title: 'Launch of the Balezaf Craft Series',
          description: 'Master distillers introduce the Balezaf spirits portfolio (Dry Gin, Premium Vodka, Zebib), bringing Ethiopian botanicals and modern mixology together.',
        },
        {
          year: '2024',
          title: 'Closed-Loop Sustainability Initiative',
          description: 'Completed a major sustainability retrofitting: installed a closed-loop condenser water recycling system reducing fresh water usage by 65%, and began upcycling spent botanicals.',
        },
        {
          year: 'Present',
          title: 'National Distribution & Beyond',
          description: 'Over 10 spirits produced daily, powering Ethiopia’s finest hotels, bars, restaurants, and retail spaces with an uncompromising standard of craft and consistency.',
        },
      ]
)
</script>

<template>
  <div class="min-h-screen bg-[#fffdf9] text-[#173b2b] selection:bg-[#c6dfbc] selection:text-[#173b2b]">
    <SiteHeader />

    <main>
      <!-- ============================================== -->
      <!-- 1. HERO SECTION: Grand Architectural Statement -->
      <!-- ============================================== -->
      <section class="relative overflow-hidden bg-[#173b2b] px-6 py-24 text-white sm:py-32 lg:px-12">
        <AmbientPattern />

        <div class="relative mx-auto max-w-7xl">
          <div class="max-w-4xl">
            <div class="flex flex-wrap items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-[#b8d7af]">
              <span>{{ t.about.badgeCompany }}</span>
              <span class="text-white/40">·</span>
              <span>{{ t.about.badgeEst }}</span>
            </div>

            <h1 class="mt-6 font-serif text-5xl leading-[1.08] tracking-tight sm:text-7xl lg:text-8xl">
              {{ t.about.title }}<br />
              <em class="font-normal text-[#b8d7af]">{{ t.about.titleItalic }}</em>
            </h1>

            <p class="mt-8 max-w-2xl text-lg leading-relaxed text-[#d8e7d4] sm:text-xl">
              {{ t.about.desc }}
            </p>

            <div class="mt-10 flex flex-wrap items-center gap-4 text-xs font-semibold">
              <NuxtLink
                to="/products"
                class="rounded-full bg-[#c6dfbc] px-7 py-3.5 text-[#173b2b] shadow-sm transition hover:bg-white"
              >
                {{ t.about.ctaPortfolio }}
              </NuxtLink>
              <NuxtLink
                to="/#contact"
                class="rounded-full border border-white/25 px-7 py-3.5 text-white backdrop-blur-xs transition hover:bg-white/10"
              >
                {{ t.about.ctaVisit }}
              </NuxtLink>
            </div>
          </div>

          <!-- Quick Stat Strip Along Hero Bottom -->
          <div class="mt-20 grid grid-cols-2 gap-6 border-t border-white/15 pt-8 sm:grid-cols-4 lg:gap-10">
            <div>
              <span class="block font-serif text-3xl font-bold text-white sm:text-4xl">1</span>
              <span class="mt-1 block text-xs uppercase tracking-wider text-[#9fc495]">
                {{ isAmharic ? 'የማምረቻ ማዕከል' : 'Production Campus' }}
              </span>
              <p class="mt-0.5 text-xs text-[#c6dfbc]/75">
                {{ isAmharic ? 'አዲስ አበባ ኢንዱስትሪ ዞን' : 'Addis Ababa Industrial Zone' }}
              </p>
            </div>
            <div>
              <span class="block font-serif text-3xl font-bold text-white sm:text-4xl">80+</span>
              <span class="mt-1 block text-xs uppercase tracking-wider text-[#9fc495]">
                {{ isAmharic ? 'መሃንዲሶች እና ባለሙያዎች' : 'Distillery Engineers' }}
              </span>
              <p class="mt-0.5 text-xs text-[#c6dfbc]/75">
                {{ isAmharic ? 'ዋና ቀማሚዎችና ቴክኒሻኖች' : 'Master distillers & technicians' }}
              </p>
            </div>
            <div>
              <span class="block font-serif text-3xl font-bold text-white sm:text-4xl">2</span>
              <span class="mt-1 block text-xs uppercase tracking-wider text-[#9fc495]">
                {{ isAmharic ? 'የስርጭት መጋዘኖች' : 'Logistics Hubs' }}
              </span>
              <p class="mt-0.5 text-xs text-[#c6dfbc]/75">
                {{ isAmharic ? 'ዘመናዊ የሙቀት መቆጣጠሪያ መጋዘኖች' : 'Warehousing & cold storage' }}
              </p>
            </div>
            <div>
              <span class="block font-serif text-3xl font-bold text-white sm:text-4xl">10+</span>
              <span class="mt-1 block text-xs uppercase tracking-wider text-[#9fc495]">
                {{ isAmharic ? 'የተለያዩ መጠጦች' : 'Spirits Manufactured' }}
              </span>
              <p class="mt-0.5 text-xs text-[#c6dfbc]/75">
                {{ isAmharic ? 'ልዩ መጠጦች እና ንፁህ አልኮል' : 'Craft spirits to industrial ethyl' }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- ============================================== -->
      <!-- 2. OBJECTIVE, VISION & PURPOSE (Tabbed)        -->
      <!-- ============================================== -->
      <section v-if="currentPillar" class="border-b border-[#dce8d7] bg-white px-6 py-24 sm:py-28 lg:px-12">
        <div class="mx-auto max-w-7xl">
          <div class="mx-auto max-w-3xl text-center">
            <p class="text-xs font-bold uppercase tracking-[0.25em] text-[#65975d]">
              {{ pillarsSection.eyebrow }}
            </p>
            <h2 class="mt-3 font-serif text-4xl font-semibold text-[#173b2b] sm:text-5xl lg:text-6xl">
              {{ pillarsSection.title }} <em class="font-normal text-[#65975d]">{{ pillarsSection.titleItalic }}</em>
            </h2>
            <p class="mt-5 text-base leading-relaxed text-[#527359]">
              {{ pillarsSection.subtitle }}
            </p>
          </div>

          <!-- Fully Visible Selector Tabs (Wrapped, Zero Overflow) -->
          <div class="mt-12 flex flex-wrap items-center justify-center gap-3">
            <button
              v-for="(item, idx) in pillarItems"
              :key="item.key"
              type="button"
              class="flex items-center gap-2.5 rounded-full px-6 py-3 text-xs font-semibold transition"
              :class="activePillarIdx === idx ? 'bg-[#173b2b] text-white shadow-md' : 'border border-[#d0ded0] bg-[#f8faf5] text-[#456b4f] hover:bg-[#e4ede1]'"
              @click="activePillarIdx = idx"
            >
              <span class="font-mono text-[10px] opacity-75">{{ item.step }}</span>
              <span>{{ item.tabLabel }}</span>
            </button>
          </div>

          <!-- Active Pillar Showcase Card -->
          <div class="mt-8 overflow-hidden rounded-3xl border border-[#dce8d7] bg-white shadow-lg transition-all duration-300">
            <div class="grid lg:grid-cols-[1.1fr_0.9fr]">
              <div class="p-8 sm:p-12">
                <div class="flex flex-wrap items-center gap-3">
                  <span class="rounded bg-[#edf4eb] px-2.5 py-1 font-mono text-xs font-bold text-[#2b5837]">
                    {{ currentPillar.step }}
                  </span>
                  <span class="text-xs font-bold uppercase tracking-wider text-[#65975d]">
                    {{ currentPillar.category }}
                  </span>
                </div>

                <h3 class="mt-4 font-serif text-3xl font-semibold text-[#173b2b] sm:text-4xl">
                  {{ currentPillar.title }}
                </h3>

                <p class="mt-3 text-sm font-semibold leading-relaxed text-[#3b6647]">
                  {{ currentPillar.summary }}
                </p>

                <p class="mt-5 text-sm leading-relaxed text-[#55715a]">
                  {{ currentPillar.description }}
                </p>

                <div class="mt-8 border-t border-[#edf3ea] pt-6">
                  <h4 class="text-xs font-bold uppercase tracking-wider text-[#173b2b]">
                    {{ pillarsSection.pillarsHeading }}
                  </h4>
                  <ul class="mt-3 grid gap-2.5 sm:grid-cols-2">
                    <li
                      v-for="highlight in currentPillar.highlights"
                      :key="highlight"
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
                    :disabled="activePillarIdx === 0"
                    class="rounded-full px-4 py-2 text-xs font-semibold text-[#173b2b] transition hover:bg-[#edf5e9] disabled:pointer-events-none disabled:opacity-30"
                    @click="activePillarIdx--"
                  >
                    {{ pillarsSection.prevBtn }}
                  </button>

                  <span class="font-mono text-xs text-[#728f76]">
                    {{ activePillarIdx + 1 }} {{ pillarsSection.ofLabel }} {{ pillarItems.length }}
                  </span>

                  <button
                    type="button"
                    :disabled="activePillarIdx === pillarItems.length - 1"
                    class="rounded-full bg-[#173b2b] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#2b593a] disabled:pointer-events-none disabled:opacity-30"
                    @click="activePillarIdx++"
                  >
                    {{ pillarsSection.nextBtn }}
                  </button>
                </div>
              </div>

              <div class="relative flex flex-col justify-between overflow-hidden bg-[#173b2b] p-8 text-white sm:p-12">
                <AmbientPattern />
                <div class="relative">
                  <div class="flex items-center justify-between text-xs text-[#9fc495]">
                    <span class="uppercase tracking-widest">{{ pillarsSection.blueprintTitle }}</span>
                    <span class="font-mono">0{{ activePillarIdx + 1 }}</span>
                  </div>

                  <h4 class="mt-6 font-serif text-2xl font-bold text-white sm:text-3xl">
                    {{ currentPillar.tag }}
                  </h4>

                  <p class="mt-4 text-xs leading-relaxed text-[#c6dfbc]">
                    {{ pillarsSection.blueprintDesc }}
                  </p>
                </div>

                <div class="relative mt-8 space-y-4 rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-xs">
                  <div
                    v-for="metric in currentPillar.metrics"
                    :key="metric.label"
                    class="flex items-center justify-between text-xs"
                  >
                    <span class="text-[#9fc495]">{{ metric.label }}</span>
                    <span class="font-semibold text-white">{{ metric.value }}</span>
                  </div>
                </div>

                <div class="relative mt-8 border-t border-white/10 pt-4 text-right">
                  <NuxtLink
                    to="/community"
                    class="text-xs font-semibold text-[#b8d7af] transition hover:text-white"
                  >
                    {{ pillarsSection.ctaText }}
                  </NuxtLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============================================== -->
      <!-- 3. INTERACTIVE MANUFACTURING PROCESS: 5 Stages -->
      <!-- ============================================== -->
      <section v-if="currentStage" class="border-b border-[#dce8d7] bg-[#f2f7ef] px-6 py-24 sm:py-32 lg:px-12">
        <div class="mx-auto max-w-7xl">
          <div class="mx-auto max-w-3xl text-center">
            <p class="text-xs font-bold uppercase tracking-[0.25em] text-[#65975d]">
              {{ lifecycle.eyebrow }}
            </p>
            <h2 class="mt-3 font-serif text-4xl font-semibold text-[#173b2b] sm:text-5xl lg:text-6xl">
              {{ lifecycle.title }} <em class="font-normal text-[#65975d]">{{ lifecycle.titleItalic }}</em>
            </h2>
            <p class="mt-5 text-base leading-relaxed text-[#527359]">
              {{ lifecycle.subtitle }}
            </p>
          </div>

          <!-- Step Selector Tabs (All 5 Tabs Fully Visible via flex-wrap, no clipping/overflow) -->
          <div class="mt-14 flex flex-wrap items-center justify-center gap-2.5">
            <button
              v-for="(item, idx) in processSteps"
              :key="item.step"
              type="button"
              class="flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition sm:px-5 sm:py-3"
              :class="activeProcessStep === idx ? 'bg-[#173b2b] text-white shadow-md' : 'border border-[#d0ded0] bg-white text-[#456b4f] hover:bg-[#e4ede1]'"
              @click="activeProcessStep = idx"
            >
              <span class="font-mono text-[10px] opacity-75">{{ item.step }}</span>
              <span class="text-left">{{ item.title }}</span>
            </button>
          </div>

          <!-- Active Step Deep-Dive Card -->
          <div class="mt-8 overflow-hidden rounded-3xl border border-[#dce8d7] bg-white shadow-lg transition-all duration-300">
            <div class="grid lg:grid-cols-[1.1fr_0.9fr]">
              <div class="p-8 sm:p-12">
                <div class="flex flex-wrap items-center gap-3">
                  <span class="rounded bg-[#edf4eb] px-2.5 py-1 font-mono text-xs font-bold text-[#2b5837]">
                    {{ lifecycle.stageLabel }} {{ currentStage.step }}
                  </span>
                  <span class="text-xs font-bold uppercase tracking-wider text-[#65975d]">
                    {{ currentStage.category }}
                  </span>
                </div>

                <h3 class="mt-4 font-serif text-3xl font-semibold text-[#173b2b] sm:text-4xl">
                  {{ currentStage.title }}
                </h3>

                <p class="mt-3 text-sm font-semibold leading-relaxed text-[#3b6647]">
                  {{ currentStage.summary }}
                </p>

                <p class="mt-5 text-sm leading-relaxed text-[#55715a]">
                  {{ currentStage.description }}
                </p>

                <div class="mt-8 border-t border-[#edf3ea] pt-6">
                  <h4 class="text-xs font-bold uppercase tracking-wider text-[#173b2b]">
                    {{ lifecycle.standardsHeading }}
                  </h4>
                  <ul class="mt-3 grid gap-2.5 sm:grid-cols-2">
                    <li
                      v-for="spec in currentStage.specs"
                      :key="spec"
                      class="flex items-center gap-2 text-xs font-medium text-[#2d5837]"
                    >
                      <span class="text-[#52965b]">✓</span>
                      <span>{{ spec }}</span>
                    </li>
                  </ul>
                </div>

                <!-- Navigation between steps -->
                <div class="mt-10 flex items-center justify-between border-t border-[#edf3ea] pt-6">
                  <button
                    type="button"
                    :disabled="activeProcessStep === 0"
                    class="rounded-full px-4 py-2 text-xs font-semibold text-[#173b2b] transition hover:bg-[#edf5e9] disabled:pointer-events-none disabled:opacity-30"
                    @click="activeProcessStep--"
                  >
                    {{ lifecycle.prevStage }}
                  </button>

                  <span class="font-mono text-xs text-[#728f76]">
                    {{ activeProcessStep + 1 }} {{ lifecycle.ofLabel }} {{ processSteps.length }}
                  </span>

                  <button
                    type="button"
                    :disabled="activeProcessStep === processSteps.length - 1"
                    class="rounded-full bg-[#173b2b] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#2b593a] disabled:pointer-events-none disabled:opacity-30"
                    @click="activeProcessStep++"
                  >
                    {{ lifecycle.nextStage }}
                  </button>
                </div>
              </div>

              <!-- Graphic / Technical Metric Box -->
              <div class="relative flex flex-col justify-between overflow-hidden bg-[#173b2b] p-8 text-white sm:p-12">
                <AmbientPattern />
                <div class="relative">
                  <div class="flex items-center justify-between text-xs text-[#9fc495]">
                    <span class="uppercase tracking-widest">{{ lifecycle.blueprintTitle }}</span>
                    <span class="font-mono">P-{{ currentStage.step }}</span>
                  </div>

                  <h4 class="mt-6 font-serif text-2xl font-bold text-white sm:text-3xl">
                    {{ currentStage.tag }}
                  </h4>

                  <p class="mt-4 text-xs leading-relaxed text-[#c6dfbc]">
                    {{ lifecycle.blueprintDesc }}
                  </p>
                </div>

                <div class="relative mt-8 space-y-4 rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-xs">
                  <div class="flex items-center justify-between text-xs">
                    <span class="text-[#9fc495]">{{ lifecycle.validationLabel }}</span>
                    <span class="font-semibold text-white">{{ lifecycle.validationValue }}</span>
                  </div>
                  <div class="flex items-center justify-between text-xs">
                    <span class="text-[#9fc495]">{{ lifecycle.atmosphereLabel }}</span>
                    <span class="font-semibold text-white">{{ lifecycle.atmosphereValue }}</span>
                  </div>
                  <div class="flex items-center justify-between text-xs">
                    <span class="text-[#9fc495]">{{ lifecycle.retentionLabel }}</span>
                    <span class="font-semibold text-white">{{ lifecycle.retentionValue }}</span>
                  </div>
                </div>

                <div class="relative mt-8 border-t border-white/10 pt-4 text-right">
                  <NuxtLink
                    to="/products"
                    class="text-xs font-semibold text-[#b8d7af] transition hover:text-white"
                  >
                    {{ lifecycle.viewBottles }}
                  </NuxtLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============================================== -->
      <!-- 4. STAFF TESTIMONIALS & MASTER CRAFTSPEOPLE    -->
      <!-- ============================================== -->
      <section class="border-b border-[#dce8d7] bg-white px-6 py-24 sm:py-32 lg:px-12">
        <div class="mx-auto max-w-7xl">
          <div class="max-w-3xl">
            <p class="text-xs font-bold uppercase tracking-[0.25em] text-[#65975d]">{{ t.about.peopleTitle }}</p>
            <h2 class="mt-4 font-serif text-4xl font-semibold leading-tight text-[#173b2b] sm:text-5xl lg:text-6xl">
              {{ t.about.peopleSubtitle }} <em class="font-normal text-[#65975d]">{{ t.about.peopleSubtitleItalic }}</em>
            </h2>
            <p class="mt-6 text-base leading-relaxed text-[#43654e] sm:text-lg">
              {{ t.about.peopleDesc }}
            </p>
          </div>

          <!-- Staff Cards Grid -->
          <div class="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="member in staffTeam"
              :key="member.name"
              class="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[#dfe9da] bg-[#fffdfa] shadow-xs transition hover:border-[#65975d]/50 hover:shadow-xl"
            >
              <div>
                <!-- Staff Image Container -->
                <div class="relative h-72 w-full overflow-hidden bg-[#173b2b] sm:h-80">
                  <img
                    :src="member.image"
                    :alt="member.name + ' - ' + member.role"
                    class="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"></div>

                  <div class="absolute bottom-4 left-5 right-5 flex items-end justify-between">
                    <div>
                      <span class="inline-block rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#173b2b] shadow-xs">
                        {{ member.tenure }}
                      </span>
                    </div>
                  </div>
                </div>

                <!-- Content & Quote -->
                <div class="p-7 sm:p-8">
                  <div class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#65975d]">
                    <span>{{ member.specialty }}</span>
                  </div>

                  <h3 class="mt-2 font-serif text-2xl font-bold text-[#173b2b]">
                    {{ member.name }}
                  </h3>
                  <p class="text-xs font-medium text-[#718e75]">
                    {{ member.role }}
                  </p>

                  <div class="relative mt-5 border-l-2 border-[#b8d7af] pl-4">
                    <p class="font-serif text-sm italic leading-relaxed text-[#2c5339]">
                      “{{ (isAmharic && member.quoteAm) ? member.quoteAm : member.quote }}”
                    </p>
                  </div>

                  <!-- Highlights List -->
                  <div class="mt-6 space-y-2 border-t border-[#edf3ea] pt-5">
                    <div
                      v-for="item in member.highlights"
                      :key="item"
                      class="flex items-center gap-2 text-xs text-[#55715a]"
                    >
                      <span class="font-bold text-[#285736]">✓</span>
                      <span>{{ item }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============================================== -->
      <!-- 5. MILESTONES: Timeline of Growth (2012–Now)   -->
      <!-- ============================================== -->
      <section class="mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:px-12">
        <div class="mx-auto max-w-2xl text-center">
          <p class="text-xs font-bold uppercase tracking-[0.22em] text-[#65975d]">{{ t.about.trajectory.eyebrow }}</p>
          <h2 class="mt-3 font-serif text-4xl font-semibold text-[#173b2b] sm:text-5xl">
            {{ t.about.trajectory.title }} <em class="font-normal text-[#65975d]">{{ t.about.trajectory.titleItalic }}</em>
          </h2>
          <p class="mt-4 text-sm text-[#55715a]">
            {{ t.about.trajectory.desc }}
          </p>
        </div>

        <div class="relative ml-4 mt-16 space-y-12 border-l-2 border-[#dce8d7] sm:ml-32 md:ml-48">
          <div
            v-for="m in milestones"
            :key="m.year"
            class="group relative pl-8 sm:pl-12"
          >
            <!-- Timeline Marker Bullet -->
            <div class="absolute -left-[9px] top-1.5 h-4 w-4 rounded-full border-2 border-white bg-[#35653c] shadow-xs transition-transform group-hover:scale-125"></div>

            <div class="top-0.5 text-right font-serif text-2xl font-bold text-[#285736] sm:absolute sm:-left-36 md:-left-44">
              {{ m.year }}
            </div>

            <div class="rounded-2xl border border-[#dfe9da] bg-white p-6 shadow-2xs transition hover:border-[#8ebb84]">
              <h3 class="font-serif text-xl font-semibold text-[#173b2b]">{{ m.title }}</h3>
              <p class="mt-2 text-xs leading-relaxed text-[#55715a]">{{ m.description }}</p>
            </div>
          </div>
        </div>
      </section>
    </main>

    <SiteFooter />
  </div>
</template>
