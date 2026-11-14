import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { broadcastNewInquiry } from '../../utils/inquiry-broadcast'

const SOURCES = new Set(['HOME', 'CONTACT', 'ORDER'])
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function text(value: unknown): string {
  return value === undefined || value === null ? '' : String(value).trim()
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const name = text(body?.name)
  const email = text(body?.email).toLowerCase()
  const phone = text(body?.phone)
  const company = text(body?.company)
  const message = text(body?.message)
  const requestedSource = text(body?.source).toUpperCase()
  const source = SOURCES.has(requestedSource) ? requestedSource : 'CONTACT'
  const orderArea = text(body?.orderArea || body?.area)
  const product = text(body?.product)
  const quantity = text(body?.quantity)

  if (!name) {
    throw createError({ statusCode: 400, statusMessage: 'Name is required.' })
  }
  if (!email || !EMAIL_PATTERN.test(email)) {
    throw createError({ statusCode: 400, statusMessage: 'A valid email address is required.' })
  }
  if (!message) {
    throw createError({ statusCode: 400, statusMessage: 'Please tell us how we can help.' })
  }
  if (source === 'ORDER' && !phone) {
    throw createError({ statusCode: 400, statusMessage: 'A phone number is required for order inquiries.' })
  }
  if (
    name.length > 120 ||
    email.length > 254 ||
    message.length > 5000 ||
    phone.length > 40 ||
    company.length > 160 ||
    orderArea.length > 40 ||
    product.length > 120 ||
    quantity.length > 120
  ) {
    throw createError({ statusCode: 400, statusMessage: 'Your inquiry is too long. Please shorten it and try again.' })
  }

  const inquiry = await prisma.inquiry.create({
    data: {
      name,
      email,
      phone: phone || null,
      company: company || null,
      message,
      source: source as 'HOME' | 'CONTACT' | 'ORDER',
      orderArea: orderArea || null,
      product: product || null,
      quantity: quantity || null,
    },
  })

  broadcastNewInquiry(inquiry as unknown as Record<string, unknown>)

  return {
    success: true,
    message: 'Your inquiry has been received.',
    data: inquiry,
  }
})
