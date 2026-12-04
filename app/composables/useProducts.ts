import { computed } from 'vue'
import defaultProductsData from '~/data/products.json'

import ananasImg from '~/assets/ananas.webp'
import apperativeImg from '~/assets/apperative.webp'
import appleImg from '~/assets/apple.webp'
import coffeeImg from '~/assets/coffee.webp'
import cognacImg from '~/assets/cognac.webp'
import ginImg from '~/assets/gin.webp'
import limeImg from '~/assets/lime.webp'
import superMintImg from '~/assets/super-mint.webp'
import uozoImg from '~/assets/uozo.webp'
import zebibImg from '~/assets/zebib.webp'

export interface ProductItem {
  id: string
  name: string
  nameAm?: string
  category: string
  categoryAm?: string
  volume: string
  volumeAm?: string
  abv: string
  abvAm?: string
  tagline: string
  taglineAm?: string
  note: string
  noteAm?: string
  imageKey: string
  imageUrl?: string | null
  color: string
  glowColor: string
  aroma: string
  aromaAm?: string
  palate: string
  palateAm?: string
  finish: string
  finishAm?: string
  serving: string
  servingAm?: string
  isTopFlagship: boolean
  sortOrder?: number
  badge?: string
}

/**
 * Returns a copy of the product with the selected language applied.
 * Missing translations fall back to the other language so content entered in
 * only English or only Amharic still renders everywhere.
 */
export function localizeProduct(product: ProductItem, isAmharic: boolean): ProductItem {
  const pick = (primary?: string, fallback?: string) =>
    primary && primary.trim() ? primary : (fallback || '')
  const localized = (en?: string, am?: string) =>
    isAmharic ? pick(am, en) : pick(en, am)

  return {
    ...product,
    name: localized(product.name, product.nameAm),
    category: localized(product.category, product.categoryAm),
    volume: localized(product.volume, product.volumeAm),
    abv: localized(product.abv, product.abvAm),
    tagline: localized(product.tagline, product.taglineAm),
    note: localized(product.note, product.noteAm),
    aroma: localized(product.aroma, product.aromaAm),
    palate: localized(product.palate, product.palateAm),
    finish: localized(product.finish, product.finishAm),
    serving: localized(product.serving, product.servingAm),
  }
}

const defaultProducts = defaultProductsData as ProductItem[]

// Map imageKey to imported asset URL
const imageMap: Record<string, string> = {
  gin: ginImg,
  uozo: uozoImg,
  zebib: zebibImg,
  cognac: cognacImg,
  coffee: coffeeImg,
  ananas: ananasImg,
  apple: appleImg,
  lime: limeImg,
  aprative: apperativeImg,
  'super-mint': superMintImg,
}

export function resolveBottleImage(keyOrUrl: string): string {
  if (!keyOrUrl) return ginImg
  if (keyOrUrl in imageMap) return imageMap[keyOrUrl]
  if (keyOrUrl.startsWith('http') || keyOrUrl.startsWith('data:') || keyOrUrl.startsWith('/')) {
    return keyOrUrl
  }
  return ginImg
}

function cloneDefaults(): ProductItem[] {
  return JSON.parse(JSON.stringify(defaultProducts))
}

async function fetchProductsFromApi(): Promise<ProductItem[]> {
  try {
    const res: any = await $fetch('/api/products')
    if (res?.success && Array.isArray(res.data)) {
      return res.data as ProductItem[]
    }
  } catch (error) {
    console.warn('Could not load products from the database:', error)
  }
  return cloneDefaults()
}

export function useProducts() {
  const { data, pending, error, refresh } = useAsyncData<ProductItem[]>(
    'products',
    fetchProductsFromApi,
    {
      default: cloneDefaults,
      server: true,
    }
  )

  const allProducts = computed(() => {
    return (data.value || []).map((p) => ({
      ...p,
      image: resolveBottleImage(p.imageUrl || p.imageKey),
      badge: getBadgeClass(p.id),
    }))
  })

  // Top flagship products for home page (strictly 3)
  const topProducts = computed(() => {
    const flagships = allProducts.value.filter((p) => p.isTopFlagship)
    if (flagships.length >= 3) return flagships.slice(0, 3)
    return allProducts.value.slice(0, 3)
  })

  async function addProduct(item: ProductItem): Promise<boolean> {
    const res: any = await $fetch('/api/products', {
      method: 'POST',
      body: item,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function updateProduct(id: string, updated: Partial<ProductItem>): Promise<boolean> {
    const res: any = await $fetch(`/api/products/${id}`, {
      method: 'PUT',
      body: updated,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function deleteProduct(id: string): Promise<boolean> {
    const res: any = await $fetch(`/api/products/${id}`, {
      method: 'DELETE',
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function importProducts(items: ProductItem[]): Promise<boolean> {
    const res: any = await $fetch('/api/products/import', {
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
    return importProducts(cloneDefaults())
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
    a.download = 'products.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function importJsonString(jsonStr: string): Promise<boolean> {
    try {
      const parsed = JSON.parse(jsonStr)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return await importProducts(parsed)
      }
    } catch (e) {
      console.error('Invalid JSON file format', e)
    }
    return false
  }

  return {
    products: allProducts,
    rawProducts: computed(() => data.value || []),
    topProducts,
    loading: pending,
    error,
    refresh,
    updateProduct,
    addProduct,
    deleteProduct,
    resetToDefaults,
    importProducts,
    exportJson,
    downloadJsonFile,
    importJsonString,
    availableImageKeys: Object.keys(imageMap),
  }
}

function getBadgeClass(id: string): string {
  switch (id) {
    case 'gin':
      return 'bg-[#e7f4e9] text-[#1f5a2b]'
    case 'uozo':
      return 'bg-[#e7f1f8] text-[#154661]'
    case 'zebib':
      return 'bg-[#faf0df] text-[#6d4111]'
    case 'cognac':
      return 'bg-[#faece6] text-[#71280d]'
    case 'coffee':
      return 'bg-[#f6eee9] text-[#4d2512]'
    case 'ananas':
      return 'bg-[#faf5de] text-[#694806]'
    case 'apple':
      return 'bg-[#fbecea] text-[#6b1e16]'
    case 'lime':
      return 'bg-[#f3f9e7] text-[#36510d]'
    case 'aprative':
      return 'bg-[#faebeb] text-[#6a1515]'
    case 'super-mint':
      return 'bg-[#e6f6ec] text-[#175e34]'
    default:
      return 'bg-[#edf5e9] text-[#2c6338]'
  }
}
