<script setup lang="ts">
import { computed } from 'vue'
import AmbientPattern from '~/components/AmbientPattern.vue'
import { useLanguage } from '~/composables/useLanguage'

const { t, isAmharic } = useLanguage()

usePageSeo({
  title: 'Community & Social Responsibility | Balezaf Alcohol & Liquors Factory PLC',
  description:
    'Discover Balezaf’s community initiatives in Ethiopia: highland watershed reforestation, solar-powered clean water stations, fair-trade farming partnerships, and youth engineering apprenticeships.',
  path: '/community',
})

const sustainabilityMetrics = computed(() =>
  isAmharic.value
    ? [
        {
          stat: '65%',
          label: 'ውሃን መልሶ መጠቀም',
          desc: 'ዝግ የማቀዝቀዣ ስርዓት በማጣራት ሂደት የሚወጣውን ውሃ መልሶ በመጠቀም የንፁህ ውሃ ፍጆታን በከፍተኛ ሁኔታ ይቀንሳል።',
        },
        {
          stat: '100%',
          label: 'የእጽዋት ተረፈ-ምርት አጠቃቀም',
          desc: 'ከማጣራት የተረፉ እህሎችና እጽዋት ለአካባቢው አርሶ አደሮች ወደሚሆን የተፈጥሮ ማዳበሪያ ይቀየራሉ።',
        },
        {
          stat: '100%',
          label: 'መልሶ ጥቅም ላይ የሚውል ማሸጊያ',
          desc: 'መልሶ ጥቅም ላይ በሚውል ብርጭቆ እና በአካባቢ ተስማሚ ወረቀትና ቀለም ብቻ የታሸጉ ምርቶች።',
        },
        {
          stat: 'ዜሮ',
          label: 'ሰው ሰራሽ ተጨማሪዎች',
          desc: 'ምንም ዓይነት ሰው ሰራሽ ማጣፈጫ፣ ቀለም ወይም ኬሚካላዊ ተጨማሪ ነገር በምርቶቻችን ውስጥ አይገባም።',
        },
      ]
    : [
        {
          stat: '65%',
          label: 'Water Recirculation',
          desc: 'Closed-loop cooling towers recycle condensation water throughout distillation, vastly reducing municipal fresh water intake.',
        },
        {
          stat: '100%',
          label: 'Botanical Upcycling',
          desc: 'Spent grain and extracted botanical biomass are converted into nutrient-rich organic compost and bio-fertilizer for local highland farmers.',
        },
        {
          stat: '100%',
          label: 'Recyclable Packaging',
          desc: 'Bottled exclusively in recyclable flint glass with lead-free closures and FSC-certified paper labels with non-toxic vegetal inks.',
        },
        {
          stat: 'Zero',
          label: 'Synthetic Additives',
          desc: 'No artificial flavorings, high-fructose corn syrups, or synthetic coloring agents are ever introduced into our spirit formulas.',
        },
      ]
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
            <div>
              <span class="block font-serif text-3xl font-bold text-white sm:text-4xl">60,000+</span>
              <span class="mt-1 block text-xs uppercase tracking-wider text-[#9fc495]">
                {{ isAmharic ? 'የተተከሉ ችግኞች' : 'Seedlings Planted' }}
              </span>
            </div>
            <div>
              <span class="block font-serif text-3xl font-bold text-white sm:text-4xl">8,500+</span>
              <span class="mt-1 block text-xs uppercase tracking-wider text-[#9fc495]">
                {{ isAmharic ? 'ንፁህ ውሃ ተጠቃሚዎች' : 'Clean Water Recipients' }}
              </span>
            </div>
            <div>
              <span class="block font-serif text-3xl font-bold text-white sm:text-4xl">120+</span>
              <span class="mt-1 block text-xs uppercase tracking-wider text-[#9fc495]">
                {{ isAmharic ? 'አጋር አርሶ አደር ቤተሰቦች' : 'Partner Farm Families' }}
              </span>
            </div>
            <div>
              <span class="block font-serif text-3xl font-bold text-white sm:text-4xl">70%+</span>
              <span class="mt-1 block text-xs uppercase tracking-wider text-[#9fc495]">
                {{ isAmharic ? 'ቋሚ ስራ ያገኙ ሰልጣኞች' : 'Apprentice Placement' }}
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- Community Photo Stories & Initiatives -->
      <section class="border-b border-[#dce8d7] bg-[#f8faf5] px-6 py-24 sm:py-28 lg:px-12">
        <div class="mx-auto max-w-7xl">
          <div class="grid gap-10 lg:grid-cols-2">
            <!-- Story 1: Highland Reforestation -->
            <div class="group flex flex-col overflow-hidden rounded-3xl border border-[#dce8d7] bg-white shadow-sm transition hover:border-[#65975d]/40 hover:shadow-xl">
              <div class="relative h-72 w-full overflow-hidden bg-[#173b2b] sm:h-84">
                <img
                  src="/images/reforestation.webp"
                  alt="Ethiopian community members planting trees in highland reforestation initiative"
                  class="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                <div class="absolute bottom-5 left-6 right-6 flex items-end justify-between">
                  <span class="rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#173b2b] backdrop-blur-xs">
                    {{ isAmharic ? 'አረንጓዴ አሻራ ፕሮጀክት' : 'Green Canopy Project' }}
                  </span>
                  <span class="text-xs font-semibold text-white/90">
                    {{ isAmharic ? 'ኦሮሚያ እና ስምጥ ሸለቆ' : 'Oromia & Rift Valley Highlands' }}
                  </span>
                </div>
              </div>

              <div class="flex flex-1 flex-col justify-between p-7 sm:p-9">
                <div>
                  <h2 class="font-serif text-2xl font-bold text-[#173b2b] sm:text-3xl">
                    {{ isAmharic ? 'የደጋ ተፋሰስ እና የችግኝ ተከላ መርሐግብር' : 'Highland Watershed & Tree Planting Initiative' }}
                  </h2>
                  <p v-if="isAmharic" class="mt-4 text-sm leading-relaxed text-[#55715a]">
                    በኢትዮጵያ ደጋማ አካባቢዎች ጥላ በሆኑት ባህር ዛፎች የተሰየመው ፋብሪካችን ከአርሶ አደር ማህበራትና ወጣቶች ጋር በመተባበር በየዓመቱ የችግኝ ተከላ ዘመቻ ያካሂዳል። እስካሁን ከ<strong>60,000+ በላይ ሀገር በቀል ችግኞች</strong> ተተክለው የአፈር መሸርሸርን ለመከላከልና የተፈጥሮ ምንጮችን ለመጠበቅ አስችለዋል።
                  </p>
                  <p v-else class="mt-4 text-sm leading-relaxed text-[#55715a]">
                    Named after <em>Balezaf</em> (ባህር ዛፍ)—the iconic trees that shade Ethiopia’s highland terrain—we lead annual community tree planting drives alongside agricultural cooperatives and local youth. Over <strong>60,000+ native acacia, wild juniper, and eucalyptus seedlings</strong> have been planted across vulnerable hillside watersheds to curb soil erosion, restore tree cover, and naturally safeguard mountain aquifer springs.
                  </p>
                </div>

                <div class="mt-8 grid grid-cols-3 gap-3 border-t border-[#edf3ea] pt-6 text-center">
                  <div>
                    <strong class="font-serif text-2xl font-bold text-[#285736] sm:text-3xl">60,000+</strong>
                    <span class="mt-0.5 block text-[11px] uppercase tracking-wider text-[#718e75]">{{ isAmharic ? 'ችግኞች' : 'Seedlings Planted' }}</span>
                  </div>
                  <div>
                    <strong class="font-serif text-2xl font-bold text-[#285736] sm:text-3xl">150+</strong>
                    <span class="mt-0.5 block text-[11px] uppercase tracking-wider text-[#718e75]">{{ isAmharic ? 'ሄክታር' : 'Hectares Protected' }}</span>
                  </div>
                  <div>
                    <strong class="font-serif text-2xl font-bold text-[#285736] sm:text-3xl">12</strong>
                    <span class="mt-0.5 block text-[11px] uppercase tracking-wider text-[#718e75]">{{ isAmharic ? 'ማህበራት' : 'Highland Co-ops' }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Story 2: Clean Water Access -->
            <div class="group flex flex-col overflow-hidden rounded-3xl border border-[#dce8d7] bg-white shadow-sm transition hover:border-[#65975d]/40 hover:shadow-xl">
              <div class="relative h-72 w-full overflow-hidden bg-[#173b2b] sm:h-84">
                <img
                  src="/images/clean-water.webp"
                  alt="Ethiopian rural community collecting potable water from modern tap stations"
                  class="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                <div class="absolute bottom-5 left-6 right-6 flex items-end justify-between">
                  <span class="rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#173b2b] backdrop-blur-xs">
                    {{ isAmharic ? 'ንፁህ የመጠጥ ውሃ' : 'Clean Water Access' }}
                  </span>
                  <span class="text-xs font-semibold text-white/90">
                    {{ isAmharic ? 'የገጠር እና አጎራባች ወረዳዎች' : 'Peri-Urban & Rural Woredas' }}
                  </span>
                </div>
              </div>

              <div class="flex flex-1 flex-col justify-between p-7 sm:p-9">
                <div>
                  <h2 class="font-serif text-2xl font-bold text-[#173b2b] sm:text-3xl">
                    {{ isAmharic ? 'በፀሐይ ኃይል የሚሰሩ የማህበረሰብ ውሃ ጣቢያዎች' : 'Solar-Powered Community Water Stations' }}
                  </h2>
                  <p v-if="isAmharic" class="mt-4 text-sm leading-relaxed text-[#55715a]">
                    ውሃ የምርታችን ልብና የሰው ልጅ መሠረታዊ ፍላጎት ነው። የውሃ ማጣሪያ ባለሙያዎቻችንን ልምድ በመጠቀም በአጎራባች የገጠር አካባቢዎች <strong>4 ጥልቅ የፀሐይ ኃይል ውሃ ጣቢያዎችን</strong> ገንብተናል። ዛሬ ከ8,500 በላይ ነዋሪዎች እና ተማሪዎች በየቀኑ ንፁህ የመጠጥ ውሃ በነጻ ያገኛሉ።
                  </p>
                  <p v-else class="mt-4 text-sm leading-relaxed text-[#55715a]">
                    Water is the heart of distillation and the essential lifeline of human dignity. We leveraged our water-treatment engineering expertise to finance, drill, and construct <strong>4 deep-aquifer solar-pumped public water tap stations</strong> in neighboring rural communities. Today, more than 8,500 residents, mothers, and school children access clean, certified drinking water daily, eliminating hours of hazardous daily collection treks.
                  </p>
                </div>

                <div class="mt-8 grid grid-cols-3 gap-3 border-t border-[#edf3ea] pt-6 text-center">
                  <div>
                    <strong class="font-serif text-2xl font-bold text-[#285736] sm:text-3xl">4</strong>
                    <span class="mt-0.5 block text-[11px] uppercase tracking-wider text-[#718e75]">{{ isAmharic ? 'የውሃ ጣቢያዎች' : 'Well Stations Built' }}</span>
                  </div>
                  <div>
                    <strong class="font-serif text-2xl font-bold text-[#285736] sm:text-3xl">8,500+</strong>
                    <span class="mt-0.5 block text-[11px] uppercase tracking-wider text-[#718e75]">{{ isAmharic ? 'ተጠቃሚዎች' : 'Villagers Served' }}</span>
                  </div>
                  <div>
                    <strong class="font-serif text-2xl font-bold text-[#285736] sm:text-3xl">{{ isAmharic ? 'ነጻ' : 'Zero' }}</strong>
                    <span class="mt-0.5 block text-[11px] uppercase tracking-wider text-[#718e75]">{{ isAmharic ? 'ለቤተሰቦች ክፍያ' : 'Cost to Families' }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Secondary Community Pillars: Farmers & Youth Apprenticeships -->
          <div class="mt-10 grid gap-6 sm:grid-cols-2">
            <div class="rounded-3xl border border-[#dce8d7] bg-white p-7 shadow-2xs sm:p-8">
              <div class="flex items-center gap-3">
                <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5e9] font-bold text-[#285736]">
                  🌱
                </div>
                <div>
                  <span class="text-[10px] font-bold uppercase tracking-wider text-[#65975d]">
                    {{ isAmharic ? 'ቀጥተኛ ፍትሃዊ ግብይት' : 'Direct Fair-Trade' }}
                  </span>
                  <h3 class="text-base font-bold text-[#173b2b]">
                    {{ isAmharic ? 'ከደጋ አርሶ አደር ቤተሰቦች ጋር አጋርነት' : 'Highland Farming Family Partnership' }}
                  </h3>
                </div>
              </div>
              <p class="mt-4 text-xs leading-relaxed text-[#55715a]">
                {{ isAmharic
                  ? 'ኮሶረት፣ ጌሾ፣ ዝንጅብል እና ሎሚ ከሚያመርቱ ከ120 በላይ አነስተኛ የኢትዮጵያ አርሶ አደር ቤተሰቦች በቀጥታ እንገዛለን። ደላሎችን በማስቀረት እና ቀጣይነት ያለው ውል በመግባት ለገጠር ቤተሰቦች ዘላቂ የገቢ ዋስትና እንሰጣለን።'
                  : 'We buy raw ingredients directly from over 120 smallholder Ethiopian farming households cultivating kosoret, wild gesho, ginger, and citrus rinds. By eliminating predatory middlemen and establishing multi-year harvest contracts with guaranteed above-market pricing, we provide predictable economic stability for rural families while securing the purest aromatic crops.'
                }}
              </p>
            </div>

            <div class="rounded-3xl border border-[#dce8d7] bg-white p-7 shadow-2xs sm:p-8">
              <div class="flex items-center gap-3">
                <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5e9] font-bold text-[#285736]">
                  ⚙️
                </div>
                <div>
                  <span class="text-[10px] font-bold uppercase tracking-wider text-[#65975d]">
                    {{ isAmharic ? 'የወጣቶች ልማት' : 'Youth Development' }}
                  </span>
                  <h3 class="text-base font-bold text-[#173b2b]">
                    {{ isAmharic ? 'የቴክኒክ እና የምህንድስና ስልጠና ፕሮግራም' : 'Distillery Engineering Apprenticeships' }}
                  </h3>
                </div>
              </div>
              <p class="mt-4 text-xs leading-relaxed text-[#55715a]">
                {{ isAmharic
                  ? 'ዓመታዊው የቴክኒክ ስልጠና ፕሮግራማችን ከአጎራባች ወረዳዎች ለሚመጡ ወጣት ሴቶችና ወንዶች ክፍያ ያለው የሙያ ስልጠና ይሰጣል። ሰልጣኞች በላብራቶሪ ፍተሻ፣ በማጣሪያ ጥገናና በማሸጊያ ቴክኖሎጂ ልምድ ያገኛሉ፤ ከ70% በላይ የሚሆኑትም በፋብሪካችን ቋሚ የስራ እድል ያገኛሉ።'
                  : 'Our annual technical apprenticeship program provides paid vocational education to young Ethiopian women and men from neighboring districts. Trainees gain hands-on expertise in chemical laboratory analysis, mechanical distillation maintenance, and automated packaging logistics. Over 70% of graduates transition directly into permanent, pension-backed positions at our campus.'
                }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- Environmental Stewardship Metrics -->
      <section class="mx-auto max-w-7xl px-6 py-20 lg:px-12 lg:py-24">
        <div class="max-w-3xl">
          <p class="text-xs font-bold uppercase tracking-[0.25em] text-[#65975d]">{{ t.community.sustainabilityEyebrow }}</p>
          <h2 class="mt-3 font-serif text-3xl font-semibold text-[#173b2b] sm:text-4xl lg:text-5xl">
            {{ t.community.sustainabilityTitle }}
            <em class="font-normal text-[#65975d]">{{ t.community.sustainabilityTitleItalic }}</em>
          </h2>
        </div>

        <div class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div
            v-for="item in sustainabilityMetrics"
            :key="item.label"
            class="rounded-3xl border border-[#dce8d7] bg-white p-6 shadow-2xs transition hover:border-[#65975d]/50"
          >
            <strong class="font-serif text-3xl font-bold text-[#285736]">{{ item.stat }}</strong>
            <h3 class="mt-2 text-sm font-bold uppercase tracking-wider text-[#173b2b]">{{ item.label }}</h3>
            <p class="mt-2 text-xs leading-relaxed text-[#55715a]">{{ item.desc }}</p>
          </div>
        </div>
      </section>
    </main>

    <SiteFooter />
  </div>
</template>
