import enDefault from '../../app/locales/en.json'
import amDefault from '../../app/locales/am.json'

export interface ContactAddress {
  address: string
  addressAm: string
}

export interface ContactSettings {
  phoneNumbers: string[]
  primaryPhone: string
  secondaryPhone: string
  emails: string[]
  email: string
  addresses: ContactAddress[]
  address: string
  addressAm: string
  businessHours: string
  businessHoursAm: string
}

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  phoneNumbers: ['0111560299', '0111573150', '0111266156', ''],
  primaryPhone: '0111560299',
  secondaryPhone: '0111573150',
  emails: ['balezafalcohol@gmail.com', '', '', ''],
  email: 'balezafalcohol@gmail.com',
  addresses: [
    { address: 'Addis Ababa, Ethiopia', addressAm: 'አዲስ አበባ፣ ኢትዮጵያ' },
    { address: '', addressAm: '' },
    { address: '', addressAm: '' },
    { address: '', addressAm: '' },
  ],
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

  const phoneNumbers = Array.isArray(input?.phoneNumbers) ? input.phoneNumbers : []
  const phones = Array.from({ length: 4 }, (_, i) => clean(phoneNumbers[i], '', 50))

  return {
    phoneNumbers: phones,
    primaryPhone: phones[0] || clean(input?.primaryPhone, DEFAULT_CONTACT_SETTINGS.primaryPhone, 50) || DEFAULT_CONTACT_SETTINGS.primaryPhone,
    secondaryPhone: typeof input?.secondaryPhone === 'string'
      ? input.secondaryPhone.trim().slice(0, 50)
      : DEFAULT_CONTACT_SETTINGS.secondaryPhone,
    emails: (() => {
      const list = Array.isArray(input?.emails) ? input.emails : [input?.email]
      return Array.from({ length: 4 }, (_, i) => clean(list[i], '', 160))
    })(),
    email: (Array.isArray(input?.emails) ? input.emails : [input?.email]).map((v: unknown) => clean(v, '', 160)).find(Boolean) || clean(input?.email, DEFAULT_CONTACT_SETTINGS.email, 160),
    addresses: (() => {
      const list = Array.isArray(input?.addresses) ? input.addresses : [{ address: input?.address, addressAm: input?.addressAm }]
      return Array.from({ length: 4 }, (_, i) => ({
        address: clean(list[i]?.address ?? list[i]?.en, list[i]?.address === '' || list[i]?.addressAm === '' ? '' : (i === 0 ? DEFAULT_CONTACT_SETTINGS.address : ''), 160),
        addressAm: clean(list[i]?.addressAm ?? list[i]?.am, list[i]?.addressAm === '' || list[i]?.address === '' ? '' : (i === 0 ? DEFAULT_CONTACT_SETTINGS.addressAm : ''), 160),
      }))
    })(),
    address: (Array.isArray(input?.addresses) ? input.addresses : [{ address: input?.address }]).map((v: any) => clean(v?.address ?? v?.en ?? v, '', 160)).find(Boolean) || clean(input?.address, DEFAULT_CONTACT_SETTINGS.address, 160),
    addressAm: (Array.isArray(input?.addresses) ? input.addresses : [{ addressAm: input?.addressAm }]).map((v: any) => clean(v?.addressAm ?? v?.am, '', 160)).find(Boolean) || clean(input?.addressAm, DEFAULT_CONTACT_SETTINGS.addressAm, 160),
    businessHours: clean(input?.businessHours, DEFAULT_CONTACT_SETTINGS.businessHours, 120),
    businessHoursAm: clean(input?.businessHoursAm, DEFAULT_CONTACT_SETTINGS.businessHoursAm, 120),
  }
}
