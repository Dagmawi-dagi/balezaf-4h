<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLanguage } from '~/composables/useLanguage'
import { formatTelHref, useSiteSettings } from '~/composables/useSiteSettings'

const { t, isAmharic } = useLanguage()
const { contactSettings } = useSiteSettings()
const inquirySent = ref(false)

const displayAddress = computed(() =>
  isAmharic.value ? contactSettings.value.addressAm : contactSettings.value.address
)
const displayHours = computed(() =>
  isAmharic.value ? contactSettings.value.businessHoursAm : contactSettings.value.businessHours
)

usePageSeo({
  title: 'Contact Balezaf | Wholesale, Distribution & Partnerships',
  description:
    'Contact the Balezaf distillery team in Addis Ababa for wholesale orders, retail distribution, partnerships, or bottle enquiries.',
  path: '/contact',
})

const submitInquiry = async (FormD: any, form$: any) => {
  const data = form$.data
  try {
    await $fetch('/api/inquiries', {
      method: 'POST',
      body: {
        name: data.name,
        email: data.email,
        message: data.message,
        source: 'CONTACT',
      },
    })
    inquirySent.value = true
    frontEndErrorFeedback().success('Thanks! Your inquiry has been received.')
    form$.reset()
  } catch (error) {
    frontEndErrorFeedback().err(error)
    throw error
  }
}
</script>

<template>
  <main class="min-h-screen bg-[#fffdf9] text-[#183b2a]">
    <SiteHeader />
    <section id="contact" class="px-6 pb-12 pt-32 lg:px-10">
      <div class="mx-auto max-w-7xl">
        <p class="text-xs font-semibold uppercase tracking-[0.28em] text-[#6d9b6b]">{{ t.contactPage.eyebrow }}</p>
        <h1 class="mt-4 max-w-3xl text-5xl font-semibold tracking-[-0.05em] text-[#183b2a] sm:text-7xl">{{ t.contactPage.title }}</h1>

        <div class="mt-12 grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div class="rounded-3xl bg-[#f1f6ed] p-8 sm:p-10">
            <p class="text-xs font-semibold uppercase tracking-[0.24em] text-[#6d9b6b]">Balezaf Alcohol & Liquor Factory PLC</p>
            <h2 class="mt-4 text-3xl font-semibold tracking-[-0.04em] text-[#183b2a]">{{ t.contactPage.cardTitle }}</h2>
            <p class="mt-4 max-w-md leading-7 text-[#587361]">{{ t.contactPage.cardDesc }}</p>
            <div class="mt-8 space-y-4 text-sm text-[#587361]">
              <p><span class="mr-2 text-[#6d9b6b]">✦</span>{{ displayAddress }}</p>
              <p>
                <span class="mr-2 text-[#6d9b6b]">✦</span>
                <a :href="formatTelHref(contactSettings.primaryPhone)" class="hover:underline">{{ contactSettings.primaryPhone }}</a>
                <template v-if="contactSettings.secondaryPhone">
                  <span class="mx-1.5 text-[#9bb89d]">·</span>
                  <a :href="formatTelHref(contactSettings.secondaryPhone)" class="hover:underline">{{ contactSettings.secondaryPhone }}</a>
                </template>
              </p>
              <p>
                <span class="mr-2 text-[#6d9b6b]">✦</span>
                <a :href="`mailto:${contactSettings.email}`" class="hover:underline">{{ contactSettings.email }}</a>
              </p>
            </div>
            <div class="mt-8 border-t border-[#d9e6d5] pt-6">
              <p class="text-xs font-semibold uppercase tracking-[0.18em] text-[#6d9b6b]">{{ t.contactPage.hoursLabel }}</p>
              <p class="mt-3 text-sm text-[#587361]">{{ displayHours }}</p>
            </div>
          </div>

          <div class="rounded-3xl border border-[#d9e6d5] bg-white p-7 shadow-[0_18px_45px_rgba(24,59,42,0.08)] sm:p-10">
            <div v-if="inquirySent" class="mb-6 rounded-xl border border-[#b8d7af] bg-[#f1f6ed] p-4 text-sm text-[#35653c]">
              {{ t.contactPage.success }}
            </div>
            <ClientOnly>
              <VueformGate>
                <Vueform :endpoint="submitInquiry">
                <TextElement
                  name="name"
                  label="Name"
                  placeholder="Your name"
                  :columns="{ container: 6 }"
                  :rules="['required']"
                />
                <TextElement
                  name="email"
                  input-type="email"
                  label="Email"
                  placeholder="you@company.com"
                  :columns="{ container: 6 }"
                  :rules="['required', 'email']"
                />
                <TextareaElement
                  name="message"
                  label="How can we help?"
                  placeholder="Tell us about your order or partnership"
                  :rows="4"
                  :rules="['required']"
                />
                <ButtonElement
                  name="submit"
                  button-label="Send inquiry ↗"
                  :submits="true"
                />
                </Vueform>
              </VueformGate>
            </ClientOnly>
          </div>
        </div>

        <div class="mt-8 overflow-hidden rounded-[2rem] border border-[#d9e6d5] bg-[#dfead9] shadow-[0_18px_45px_rgba(24,59,42,0.1)]">
          <iframe
            :title="t.contactPage.mapTitle"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2985.991199337305!2d38.74526287353448!3d9.038472991023255!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x164b8f59d1ba363f%3A0x65e63546f4781146!2sBalezaf%20Alcohol%20Factory%20Store!5e1!3m2!1sen!2set!4v1796388846553!5m2!1sen!2set"
            class="h-[420px] w-full border-0 sm:h-[520px]"
            allowfullscreen=""
            loading="lazy"
            referrerpolicy="strict-origin-when-cross-origin"
          ></iframe>
        </div>
      </div>
    </section>
    <SiteFooter />
  </main>
</template>
