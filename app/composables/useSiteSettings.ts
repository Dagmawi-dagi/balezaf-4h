import { computed } from 'vue'

export interface ContactSettings {
  primaryPhone: string
  secondaryPhone: string
  email: string
  address: string
  addressAm: string
  businessHours: string
  businessHoursAm: string
}

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  primaryPhone: '+251 911 220 344',
  secondaryPhone: '+251 914 705 766',
  email: 'balezafalcohol@gmail.com',
  address: 'Addis Ababa, Ethiopia',
  addressAm: 'አዲስ አበባ፣ ኢትዮጵያ',
  businessHours: 'Mon – Sat: 8:30 AM – 6:00 PM',
  businessHoursAm: 'ሰኞ – ቅዳሜ: 2:30 – 12:00',
}

export function formatTelHref(phone: string): string {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '')
  return cleaned ? `tel:${cleaned}` : 'tel:+251914300007'
}

export function useSiteSettings() {
  const { data, refresh } = useAsyncData<ContactSettings>(
    'site-settings-contact',
    async () => {
      try {
        const res: any = await $fetch('/api/site-settings')
        if (res?.success && res.data) {
          return { ...DEFAULT_CONTACT_SETTINGS, ...res.data }
        }
      } catch {
        // Fallback to defaults if DB is unavailable
      }
      return { ...DEFAULT_CONTACT_SETTINGS }
    },
    {
      default: () => ({ ...DEFAULT_CONTACT_SETTINGS }),
      server: true,
    }
  )

  const contactSettings = computed<ContactSettings>(() => data.value || DEFAULT_CONTACT_SETTINGS)

  async function saveContactSettings(updated: Partial<ContactSettings>): Promise<boolean> {
    const res: any = await $fetch('/api/site-settings', {
      method: 'PUT',
      body: { ...contactSettings.value, ...updated },
    })
    if (res?.success && res.data) {
      data.value = { ...DEFAULT_CONTACT_SETTINGS, ...res.data }
      return true
    }
    return false
  }

  return {
    contactSettings,
    refreshSiteSettings: refresh,
    saveContactSettings,
    formatTelHref,
  }
}
