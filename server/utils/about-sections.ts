import { createError } from 'h3'
import { prisma } from './prisma'
import { deepMergeObjects, getDefaultLocales } from './site-settings'

export type AboutSectionVariant = 'process' | 'principles'
export type AboutSectionLang = 'en' | 'am'

function text(value: unknown, maxLength = 4000): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

function bool(value: unknown, fallback = true): boolean {
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') return !['false', '0', 'no'].includes(value.toLowerCase())
  return Boolean(value)
}

function number(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback
}

function stringList(value: unknown, maxLength = 600): string[] {
  if (!Array.isArray(value)) return []
  return value.map((entry) => text(entry, maxLength)).filter(Boolean)
}

function metricList(value: unknown) {
  if (!Array.isArray(value)) return []
  return value.map((entry: any) => ({
    label: text(entry?.label, 300),
    value: text(entry?.value, 160),
  }))
}

function sanitizeTab(input: any) {
  return {
    step: text(input?.step, 24),
    tabLabel: text(input?.tabLabel ?? input?.title, 300),
    category: text(input?.category, 300),
    title: text(input?.title, 400),
    summary: text(input?.summary, 2000),
    description: text(input?.description, 12000),
    tag: text(input?.tag, 400),
    bullets: stringList(input?.bullets ?? input?.specs ?? input?.highlights),
    metrics: metricList(input?.metrics),
  }
}

function sanitizeLang(input: any) {
  return {
    eyebrow: text(input?.eyebrow, 300),
    title: text(input?.title, 400),
    titleItalic: text(input?.titleItalic, 400),
    subtitle: text(input?.subtitle, 3000),

    // Labels shared by both layouts.
    stageLabel: text(input?.stageLabel, 160),
    standardsHeading: text(input?.standardsHeading, 300),
    highlightsHeading: text(input?.highlightsHeading ?? input?.standardsHeading, 300),
    blueprintTitle: text(input?.blueprintTitle, 300),
    blueprintDesc: text(input?.blueprintDesc, 3000),
    prevLabel: text(input?.prevLabel ?? input?.prevStage ?? input?.prevBtn, 160),
    nextLabel: text(input?.nextLabel ?? input?.nextStage ?? input?.nextBtn, 160),
    ofLabel: text(input?.ofLabel, 80),
    linkLabel: text(input?.linkLabel ?? input?.viewBottles ?? input?.ctaText, 300),
    linkHref: text(input?.linkHref, 500) || '/products',

    // Process layout's technical metric strip.
    validationLabel: text(input?.validationLabel, 200),
    validationValue: text(input?.validationValue, 200),
    atmosphereLabel: text(input?.atmosphereLabel, 200),
    atmosphereValue: text(input?.atmosphereValue, 200),
    retentionLabel: text(input?.retentionLabel, 200),
    retentionValue: text(input?.retentionValue, 200),

    tabs: Array.isArray(input?.tabs) ? input.tabs.map(sanitizeTab) : [],
  }
}

export function toAboutSectionData(input: any) {
  const rawContent = input?.content && typeof input.content === 'object' ? input.content : input
  // The About page now always renders the Principles layout, so ignore any
  // legacy layout value and store every section as principles.
  const variant: AboutSectionVariant = 'principles'

  return {
    variant,
    content: {
      en: sanitizeLang(rawContent?.en),
      am: sanitizeLang(rawContent?.am),
    },
    sortOrder: number(input?.sortOrder, 0),
    isPublished: bool(input?.isPublished, true),
  }
}

function mapTab(input: any) {
  return {
    step: text(input?.step, 24),
    tabLabel: text(input?.tabLabel ?? input?.title, 300),
    category: text(input?.category, 300),
    title: text(input?.title, 400),
    summary: text(input?.summary, 2000),
    description: text(input?.description, 12000),
    tag: text(input?.tag, 400),
    bullets: stringList(input?.bullets ?? input?.specs ?? input?.highlights),
    metrics: metricList(input?.metrics),
  }
}

function mapLocaleSection(section: any, variant: AboutSectionVariant) {
  return {
    eyebrow: text(section?.eyebrow, 300),
    title: text(section?.title, 400),
    titleItalic: text(section?.titleItalic, 400),
    subtitle: text(section?.subtitle, 3000),
    stageLabel: text(section?.stageLabel, 160),
    standardsHeading: text(section?.standardsHeading, 300),
    highlightsHeading: text(section?.pillarsHeading ?? section?.standardsHeading, 300),
    blueprintTitle: text(section?.blueprintTitle, 300),
    blueprintDesc: text(section?.blueprintDesc, 3000),
    prevLabel: text(section?.prevStage ?? section?.prevBtn, 160),
    nextLabel: text(section?.nextStage ?? section?.nextBtn, 160),
    ofLabel: text(section?.ofLabel, 80),
    linkLabel: text(section?.viewBottles ?? section?.ctaText, 300),
    linkHref: variant === 'principles' ? '/community' : '/products',
    validationLabel: text(section?.validationLabel, 200),
    validationValue: text(section?.validationValue, 200),
    atmosphereLabel: text(section?.atmosphereLabel, 200),
    atmosphereValue: text(section?.atmosphereValue, 200),
    retentionLabel: text(section?.retentionLabel, 200),
    retentionValue: text(section?.retentionValue, 200),
    tabs: Array.isArray(section?.stages ?? section?.items)
      ? (section.stages ?? section.items).map(mapTab)
      : [],
  }
}

async function getEffectiveLocales() {
  const defaults = getDefaultLocales()
  try {
    const records = await prisma.siteSetting.findMany({
      where: { key: { in: ['locale:en', 'locale:am'] } },
    })
    const map = new Map(records.map((record) => [record.key, record.value]))
    return {
      en: map.has('locale:en')
        ? deepMergeObjects(defaults.en, map.get('locale:en'))
        : defaults.en,
      am: map.has('locale:am')
        ? deepMergeObjects(defaults.am, map.get('locale:am'))
        : defaults.am,
    }
  } catch {
    return defaults
  }
}

/**
 * Builds the default About sections from the currently stored locale bundle, so
 * the existing Manufacturing Lifecycle and Objective/Vision/Purpose content is
 * preserved the first time the database table is populated.
 */
export async function getAboutSectionDefaults(): Promise<any[]> {
  const locales = await getEffectiveLocales()
  const lifecycleEn = locales.en?.about?.lifecycle
  const lifecycleAm = locales.am?.about?.lifecycle
  const pillarsEn = locales.en?.about?.pillars
  const pillarsAm = locales.am?.about?.pillars

  const sections: any[] = []

  if (pillarsEn || pillarsAm) {
    sections.push({
      id: 'default-principles',
      variant: 'principles',
      sortOrder: 0,
      isPublished: true,
      content: {
        en: mapLocaleSection(pillarsEn || {}, 'principles'),
        am: mapLocaleSection(pillarsAm || pillarsEn || {}, 'principles'),
      },
    })
  }

  if (lifecycleEn || lifecycleAm) {
    sections.push({
      id: 'default-process',
      variant: 'principles',
      sortOrder: 1,
      isPublished: true,
      content: {
        en: mapLocaleSection(lifecycleEn || {}, 'process'),
        am: mapLocaleSection(lifecycleAm || lifecycleEn || {}, 'process'),
      },
    })
  }

  return sections
}

/**
 * Populates about_sections from the current locale content the first time the
 * list is requested. Afterwards the database is the source of truth.
 */
export async function ensureAboutSectionsSeeded() {
  // The dev server keeps the Prisma client in memory; after a schema change it
  // must be regenerated and the server restarted before the model exists.
  if (!(prisma as any).aboutSection) {
    throw createError({
      statusCode: 503,
      statusMessage:
        'About section database client is out of date. Run "npx prisma generate" and restart the server.',
    })
  }

  const count = await prisma.aboutSection.count()
  if (count > 0) return

  const sections = await getAboutSectionDefaults()
  if (!sections.length) return

  await prisma.$transaction(
    sections.map((section) =>
      prisma.aboutSection.create({
        data: toAboutSectionData(section),
      })
    )
  )
}
