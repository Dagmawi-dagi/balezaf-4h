import { computed } from 'vue'
import defaultTestimonialsData from '~/data/testimonials.json'

export type TestimonialType = 'customer' | 'employee'

export interface CustomerTestimonial {
  id: string
  type: 'customer'
  author: string
  title: string
  titleAm?: string
  establishment: string
  establishmentAm?: string
  quote: string
  quoteAm?: string
  rating: number
  badge: string
  initials?: string
  avatar?: string
  featured?: boolean
  createdAt?: string
}

export interface EmployeeTestimonial {
  id: string
  type: 'employee'
  name: string
  role: string
  tenure: string
  image: string
  specialty: string
  quote: string
  quoteAm?: string
  highlights: string[]
  createdAt?: string
}

export type TestimonialItem = CustomerTestimonial | EmployeeTestimonial

const defaultTestimonials = defaultTestimonialsData as TestimonialItem[]

function cloneDefaults(): TestimonialItem[] {
  return JSON.parse(JSON.stringify(defaultTestimonials))
}

async function fetchTestimonialsFromApi(): Promise<TestimonialItem[]> {
  try {
    const res: any = await $fetch('/api/testimonials')
    if (res?.success && Array.isArray(res.data)) {
      return res.data as TestimonialItem[]
    }
  } catch (error) {
    console.warn('Could not load testimonials from the database:', error)
  }
  return cloneDefaults()
}

export function useTestimonials() {
  const { data, pending, error, refresh } = useAsyncData<TestimonialItem[]>(
    'testimonials',
    fetchTestimonialsFromApi,
    {
      default: cloneDefaults,
      server: true,
    }
  )

  const allTestimonials = computed(() => data.value || [])

  const customerTestimonials = computed<CustomerTestimonial[]>(() =>
    allTestimonials.value.filter((t): t is CustomerTestimonial => t.type === 'customer')
  )

  const employeeTestimonials = computed<EmployeeTestimonial[]>(() =>
    allTestimonials.value.filter((t): t is EmployeeTestimonial => t.type === 'employee')
  )

  async function addTestimonial(
    item: Omit<TestimonialItem, 'id' | 'createdAt'> & { id?: string; createdAt?: string }
  ): Promise<boolean> {
    const res: any = await $fetch('/api/testimonials', {
      method: 'POST',
      body: item,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function updateTestimonial(id: string, updates: Partial<TestimonialItem>): Promise<boolean> {
    const res: any = await $fetch(`/api/testimonials/${id}`, {
      method: 'PUT',
      body: updates,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function deleteTestimonial(id: string): Promise<boolean> {
    const res: any = await $fetch(`/api/testimonials/${id}`, {
      method: 'DELETE',
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function importTestimonials(items: TestimonialItem[]): Promise<boolean> {
    const res: any = await $fetch('/api/testimonials/import', {
      method: 'POST',
      body: { items },
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function resetToDefaults(): Promise<boolean> {
    return importTestimonials(cloneDefaults())
  }

  function exportJson(): string {
    return JSON.stringify(data.value || [], null, 2)
  }

  function downloadJsonFile() {
    if (typeof window === 'undefined') return
    const jsonStr = exportJson()
    const blob = new Blob([jsonStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'balezaf-testimonials.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function importJsonString(jsonStr: string): Promise<boolean> {
    try {
      const parsed = JSON.parse(jsonStr)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return await importTestimonials(parsed)
      }
    } catch (err) {
      console.error('Failed to import testimonials JSON:', err)
    }
    return false
  }

  return {
    allTestimonials,
    customerTestimonials,
    employeeTestimonials,
    loading: pending,
    error,
    refresh,
    fetchServerTestimonials: refresh,
    addTestimonial,
    updateTestimonial,
    deleteTestimonial,
    resetToDefaults,
    importTestimonials,
    exportJson,
    downloadJsonFile,
    importJsonString,
  }
}
