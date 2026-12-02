import { defineEventHandler } from 'h3'
import { prisma } from '../../utils/prisma'
import { deepMergeObjects, getDefaultLocales } from '../../utils/site-settings'

export default defineEventHandler(async () => {
  const defaults = getDefaultLocales()

  try {
    const records = await prisma.siteSetting.findMany({
      where: {
        key: { in: ['locale:en', 'locale:am'] },
      },
    })

    const map = new Map(records.map((r) => [r.key, r.value]))
    const en = map.has('locale:en')
      ? deepMergeObjects(defaults.en, map.get('locale:en'))
      : defaults.en
    const am = map.has('locale:am')
      ? deepMergeObjects(defaults.am, map.get('locale:am'))
      : defaults.am

    return {
      success: true,
      data: { en, am },
    }
  } catch (err) {
    console.warn('Could not load locale overrides from DB, serving defaults:', err)
    return {
      success: true,
      data: defaults,
    }
  }
})
