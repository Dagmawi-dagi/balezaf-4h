import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { deepMergeObjects, getDefaultLocales, isPlainObject } from '../../utils/site-settings'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  const defaults = getDefaultLocales()

  if (body?.reset === true) {
    await prisma.siteSetting.deleteMany({
      where: { key: { in: ['locale:en', 'locale:am'] } },
    })
    return {
      success: true,
      data: defaults,
    }
  }

  const enInput = body?.en
  const amInput = body?.am

  if (!isPlainObject(enInput) && !isPlainObject(amInput)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Provide valid en and/or am JSON locale objects.',
    })
  }

  let savedEn = defaults.en
  let savedAm = defaults.am

  if (isPlainObject(enInput)) {
    savedEn = deepMergeObjects(defaults.en, enInput)
    await prisma.siteSetting.upsert({
      where: { key: 'locale:en' },
      update: { value: savedEn },
      create: { key: 'locale:en', value: savedEn },
    })
  } else {
    const existingEn = await prisma.siteSetting.findUnique({ where: { key: 'locale:en' } })
    if (existingEn) savedEn = deepMergeObjects(defaults.en, existingEn.value)
  }

  if (isPlainObject(amInput)) {
    savedAm = deepMergeObjects(defaults.am, amInput)
    await prisma.siteSetting.upsert({
      where: { key: 'locale:am' },
      update: { value: savedAm },
      create: { key: 'locale:am', value: savedAm },
    })
  } else {
    const existingAm = await prisma.siteSetting.findUnique({ where: { key: 'locale:am' } })
    if (existingAm) savedAm = deepMergeObjects(defaults.am, existingAm.value)
  }

  return {
    success: true,
    data: {
      en: savedEn,
      am: savedAm,
    },
  }
})
