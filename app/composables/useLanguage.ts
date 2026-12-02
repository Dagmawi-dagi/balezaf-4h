import { computed } from 'vue'
import enDefault from '~/locales/en.json'
import amDefault from '~/locales/am.json'

export type Locale = 'en' | 'am'

const STORAGE_KEY = 'balezaf_preferred_language'

export interface LocaleBundle {
  en: Record<string, any>
  am: Record<string, any>
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function mergeLocales<T extends Record<string, any>>(base: T, override: unknown): T {
  if (!isPlainObject(override)) return JSON.parse(JSON.stringify(base))
  const out: Record<string, any> = JSON.parse(JSON.stringify(base))
  for (const [key, val] of Object.entries(override)) {
    if (isPlainObject(val) && isPlainObject(out[key])) {
      out[key] = mergeLocales(out[key], val)
    } else if (val !== undefined) {
      out[key] = val
    }
  }
  return out as T
}

export function getDefaultLocaleBundle(): LocaleBundle {
  return {
    en: JSON.parse(JSON.stringify(enDefault)),
    am: JSON.parse(JSON.stringify(amDefault)),
  }
}

export function useLanguage() {
  const currentLocale = useState<Locale>('balezaf-locale', () => 'en')
  const isInitialized = useState<boolean>('balezaf-locale-init', () => false)
  const bundle = useState<LocaleBundle>('balezaf-locale-bundle', () => getDefaultLocaleBundle())
  const localesLoaded = useState<boolean>('balezaf-locales-loaded', () => false)

  const updateHtmlLang = (locale: Locale) => {
    if (import.meta.client && document.documentElement) {
      document.documentElement.lang = locale
    }
  }

  const refreshLocales = async () => {
    try {
      const res: any = await $fetch('/api/locales')
      if (res?.success && res.data) {
        bundle.value = {
          en: mergeLocales(enDefault as any, res.data.en),
          am: mergeLocales(amDefault as any, res.data.am),
        }
        localesLoaded.value = true
      }
    } catch {
      // Keep bundled defaults if API is unreachable
    }
  }

  const saveLocales = async (payload: { en?: Record<string, any>; am?: Record<string, any>; reset?: boolean }) => {
    const res: any = await $fetch('/api/locales', {
      method: 'PUT',
      body: payload,
    })
    if (res?.success && res.data) {
      bundle.value = {
        en: mergeLocales(enDefault as any, res.data.en),
        am: mergeLocales(amDefault as any, res.data.am),
      }
      localesLoaded.value = true
      return true
    }
    return false
  }

  const initLanguage = () => {
    if (import.meta.server) return

    if (!localesLoaded.value) {
      refreshLocales()
    }

    if (isInitialized.value) return
    isInitialized.value = true

    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Locale | null
      if (saved === 'en' || saved === 'am') {
        currentLocale.value = saved
      } else if (navigator.language && navigator.language.toLowerCase().startsWith('am')) {
        currentLocale.value = 'am'
      }
    } catch {
      // Ignore localStorage errors
    }

    updateHtmlLang(currentLocale.value)
  }

  const setLocale = (locale: Locale) => {
    currentLocale.value = locale
    if (import.meta.client) {
      try {
        localStorage.setItem(STORAGE_KEY, locale)
      } catch {
        // Ignore localStorage errors
      }
      updateHtmlLang(locale)
    }
  }

  const toggleLocale = () => {
    setLocale(currentLocale.value === 'en' ? 'am' : 'en')
  }

  const t = computed(() => bundle.value[currentLocale.value] as typeof enDefault)
  const isAmharic = computed(() => currentLocale.value === 'am')

  return {
    currentLocale,
    isAmharic,
    t,
    bundle,
    setLocale,
    toggleLocale,
    initLanguage,
    refreshLocales,
    saveLocales,
  }
}
