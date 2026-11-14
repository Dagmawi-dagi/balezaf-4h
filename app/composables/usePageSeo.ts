interface PageSeoOptions {
  title: string
  description: string
  path?: string
  image?: string
  type?: 'website' | 'article'
  noIndex?: boolean
}

/**
 * Applies consistent page metadata, canonical URLs, and social previews.
 */
export function usePageSeo(options: PageSeoOptions) {
  const route = useRoute()
  const config = useRuntimeConfig()

  const siteUrl = String(config.public.siteUrl || 'https://balezaf.com').replace(/\/$/, '')
  const path = options.path || route.path
  const url = `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`
  const image = options.image
    ? options.image.startsWith('http')
      ? options.image
      : `${siteUrl}${options.image.startsWith('/') ? '' : '/'}${options.image}`
    : undefined

  useSeoMeta({
    title: options.title,
    description: options.description,
    ogType: options.type || 'website',
    ogTitle: options.title,
    ogDescription: options.description,
    ogUrl: url,
    ogSiteName: 'Balezaf Alcohol & Liquors Factory PLC',
    ogImage: image,
    twitterCard: image ? 'summary_large_image' : 'summary',
    twitterTitle: options.title,
    twitterDescription: options.description,
    twitterImage: image,
    robots: options.noIndex ? 'noindex, nofollow' : 'index, follow',
  })

  useHead({
    link: [{ rel: 'canonical', href: url }],
  })
}
