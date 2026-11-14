function text(value: unknown, fallback = ''): string {
  return value === undefined || value === null ? fallback : String(value).trim()
}

function optionalText(value: unknown): string | null {
  const valueText = text(value)
  return valueText ? valueText : null
}

function optionalInt(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.trunc(parsed) : null
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => text(item)).filter(Boolean)
}

export function toProductData(body: any) {
  return {
    name: text(body?.name),
    category: text(body?.category, 'Craft Spirit'),
    volume: text(body?.volume, '750ml'),
    abv: text(body?.abv, '40% Vol.'),
    tagline: text(body?.tagline),
    note: text(body?.note),
    imageKey: text(body?.imageKey, 'gin'),
    imageUrl: optionalText(body?.imageUrl),
    color: text(body?.color, '#52965b'),
    glowColor: text(body?.glowColor, 'rgba(82, 150, 91, 0.45)'),
    aroma: text(body?.aroma),
    palate: text(body?.palate),
    finish: text(body?.finish),
    serving: text(body?.serving),
    isTopFlagship: Boolean(body?.isTopFlagship),
    sortOrder: optionalInt(body?.sortOrder) ?? 0,
  }
}

export function toEventData(body: any) {
  return {
    title: text(body?.title),
    date: text(body?.date),
    place: text(body?.place),
    category: text(body?.category, 'UPCOMING EVENT'),
    text: text(body?.text),
    image: optionalText(body?.image),
    status: text(body?.status, 'Published'),
    sortOrder: optionalInt(body?.sortOrder) ?? 0,
  }
}

export function toTestimonialData(body: any) {
  const typeValue = text(body?.type, 'customer').toUpperCase()
  const type = typeValue === 'EMPLOYEE' ? 'EMPLOYEE' : 'CUSTOMER'

  return {
    type: type as 'CUSTOMER' | 'EMPLOYEE',
    author: optionalText(body?.author),
    title: optionalText(body?.title),
    titleAm: optionalText(body?.titleAm),
    establishment: optionalText(body?.establishment),
    establishmentAm: optionalText(body?.establishmentAm),
    rating: optionalInt(body?.rating),
    badge: optionalText(body?.badge),
    initials: optionalText(body?.initials),
    avatar: optionalText(body?.avatar),
    featured: Boolean(body?.featured),
    name: optionalText(body?.name),
    role: optionalText(body?.role),
    tenure: optionalText(body?.tenure),
    image: optionalText(body?.image),
    specialty: optionalText(body?.specialty),
    quote: text(body?.quote),
    quoteAm: optionalText(body?.quoteAm),
    highlights: stringArray(body?.highlights),
    sortOrder: optionalInt(body?.sortOrder) ?? 0,
  }
}

export function serializeTestimonial(testimonial: any) {
  return {
    ...testimonial,
    type: testimonial.type === 'EMPLOYEE' ? 'employee' : 'customer',
    createdAt: testimonial.createdAt instanceof Date
      ? testimonial.createdAt.toISOString()
      : testimonial.createdAt,
    updatedAt: testimonial.updatedAt instanceof Date
      ? testimonial.updatedAt.toISOString()
      : testimonial.updatedAt,
  }
}
