import { computed } from 'vue'

export type AboutSectionVariant = 'process' | 'principles'
export type AboutSectionLang = 'en' | 'am'

export interface AboutSectionMetric {
  label: string
  value: string
}

export interface AboutSectionTab {
  step: string
  tabLabel: string
  category: string
  title: string
  summary: string
  description: string
  tag: string
  bullets: string[]
  metrics: AboutSectionMetric[]
}

export interface AboutSectionContent {
  eyebrow: string
  title: string
  titleItalic: string
  subtitle: string
  stageLabel: string
  standardsHeading: string
  highlightsHeading: string
  blueprintTitle: string
  blueprintDesc: string
  prevLabel: string
  nextLabel: string
  ofLabel: string
  linkLabel: string
  linkHref: string
  validationLabel: string
  validationValue: string
  atmosphereLabel: string
  atmosphereValue: string
  retentionLabel: string
  retentionValue: string
  tabs: AboutSectionTab[]
}

export interface AboutSection {
  id: string
  variant: AboutSectionVariant
  content: {
    en: AboutSectionContent
    am: AboutSectionContent
  }
  sortOrder: number
  isPublished: boolean
}

export function emptyAboutSectionContent(): AboutSectionContent {
  return {
    eyebrow: '',
    title: '',
    titleItalic: '',
    subtitle: '',
    stageLabel: '',
    standardsHeading: '',
    highlightsHeading: '',
    blueprintTitle: '',
    blueprintDesc: '',
    prevLabel: '',
    nextLabel: '',
    ofLabel: '',
    linkLabel: '',
    linkHref: '/products',
    validationLabel: '',
    validationValue: '',
    atmosphereLabel: '',
    atmosphereValue: '',
    retentionLabel: '',
    retentionValue: '',
    tabs: [],
  }
}

export function emptyAboutSectionTab(): AboutSectionTab {
  return {
    step: '',
    tabLabel: '',
    category: '',
    title: '',
    summary: '',
    description: '',
    tag: '',
    bullets: [],
    metrics: [],
  }
}

export function emptyAboutSection(): AboutSection {
  return {
    id: '',
    variant: 'principles',
    content: {
      en: emptyAboutSectionContent(),
      am: emptyAboutSectionContent(),
    },
    sortOrder: 0,
    isPublished: true,
  }
}

async function fetchSections(includeAll: boolean): Promise<AboutSection[]> {
  try {
    const res: any = await $fetch(
      includeAll ? '/api/about-sections?all=true' : '/api/about-sections'
    )
    if (res?.success && Array.isArray(res.data)) {
      return res.data as AboutSection[]
    }
  } catch (error) {
    console.warn('Could not load about sections from the database:', error)
  }
  return []
}

export function useAboutSections(options: { all?: boolean } = {}) {
  const includeAll = Boolean(options.all)
  const key = includeAll ? 'about-sections-admin' : 'about-sections'

  const { data, pending, error, refresh } = useAsyncData<AboutSection[]>(
    key,
    () => fetchSections(includeAll),
    {
      default: () => [],
      server: true,
    }
  )

  const sections = computed(() => data.value || [])

  async function addSection(section: Partial<AboutSection>): Promise<boolean> {
    const res: any = await $fetch('/api/about-sections', {
      method: 'POST',
      body: section,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function updateSection(
    id: string,
    section: Partial<AboutSection>
  ): Promise<boolean> {
    const res: any = await $fetch(`/api/about-sections/${id}`, {
      method: 'PUT',
      body: section,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function deleteSection(id: string): Promise<boolean> {
    const res: any = await $fetch(`/api/about-sections/${id}`, {
      method: 'DELETE',
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function resetSections(): Promise<boolean> {
    const res: any = await $fetch('/api/about-sections/reset', { method: 'POST' })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  return {
    sections,
    loading: pending,
    error,
    refresh,
    addSection,
    updateSection,
    deleteSection,
    resetSections,
  }
}
