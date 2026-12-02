import enDefault from '../../app/locales/en.json'
import amDefault from '../../app/locales/am.json'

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
  primaryPhone: '+251 914 300 007',
  secondaryPhone: '+251 914 705 089',
  email: 'balezafalcohol@gmail.com',
  address: 'Addis Ababa, Ethiopia',
  addressAm: 'አዲስ አበባ፣ ኢትዮጵያ',
  businessHours: 'Mon – Sat: 8:30 AM – 6:00 PM',
  businessHoursAm: 'ሰኞ – ቅዳሜ: 2:30 – 12:00',
}

export function isPlainObject(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Recursively merges DB overrides onto default locale objects while preserving
 * arrays (e.g. manufacturing stages, vision/purpose/objective tabs) cleanly.
 */
export function deepMergeObjects<T extends Record<string, any>>(base: T, override: unknown): T {
  if (!isPlainObject(override)) return JSON.parse(JSON.stringify(base))
  const result: Record<string, any> = JSON.parse(JSON.stringify(base))
  for (const [key, val] of Object.entries(override)) {
    if (isPlainObject(val) && isPlainObject(result[key])) {
      result[key] = deepMergeObjects(result[key], val)
    } else if (val !== undefined) {
      result[key] = val
    }
  }
  return result as T
}

export function getDefaultLocales() {
  return {
    en: JSON.parse(JSON.stringify(enDefault)),
    am: JSON.parse(JSON.stringify(amDefault)),
  }
}

export function sanitizeContactSettings(input: any): ContactSettings {
  const clean = (val: unknown, fallback: string, maxLen = 160) => {
    const str = typeof val === 'string' ? val.trim() : ''
    return str ? str.slice(0, maxLen) : fallback
  }

  return {
    primaryPhone: clean(input?.primaryPhone, DEFAULT_CONTACT_SETTINGS.primaryPhone, 50),
    secondaryPhone: typeof input?.secondaryPhone === 'string'
      ? input.secondaryPhone.trim().slice(0, 50)
      : DEFAULT_CONTACT_SETTINGS.secondaryPhone,
    email: clean(input?.email, DEFAULT_CONTACT_SETTINGS.email, 160),
    address: clean(input?.address, DEFAULT_CONTACT_SETTINGS.address, 160),
    addressAm: clean(input?.addressAm, DEFAULT_CONTACT_SETTINGS.addressAm, 160),
    businessHours: clean(input?.businessHours, DEFAULT_CONTACT_SETTINGS.businessHours, 120),
    businessHoursAm: clean(input?.businessHoursAm, DEFAULT_CONTACT_SETTINGS.businessHoursAm, 120),
  }
}
