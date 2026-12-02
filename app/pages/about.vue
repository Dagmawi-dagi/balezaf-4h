<script setup lang="ts">
import { computed } from 'vue'
import AmbientPattern from '~/components/AmbientPattern.vue'
import AboutPrinciplesSection from '~/components/AboutPrinciplesSection.vue'
import AboutProcessSection from '~/components/AboutProcessSection.vue'
import { useAboutSections } from '~/composables/useAboutSections'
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

// DB-backed tabbed sections (heading + tabs + content card). Admins can add as
// many as needed from the About Lifecycle tab in the admin workspace.
const { sections: aboutSectionRecords } = useAboutSections()
const aboutSections = computed(() =>
  aboutSectionRecords.value.map((section) => ({
    id: section.id,
    variant: section.variant,
    ...(isAmharic.value ? section.content.am : section.content.en),
  }))
)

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
      <!-- 2. DYNAMIC TABBED SECTIONS (DB-BACKED)         -->
      <!-- ============================================== -->
      <component
        :is="section.variant === 'principles' ? AboutPrinciplesSection : AboutProcessSection"
        v-for="section in aboutSections"
        :key="section.id"
        :section="section"
      />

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
