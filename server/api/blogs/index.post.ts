import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export default defineEventHandler(async (event) => {
  const user = requireAdmin(event)
  const body = await readBody(event)

  const {
    title,
    titleAm,
    category,
    categoryAm,
    excerpt,
    excerptAm,
    content,
    contentAm,
    imageUrl,
    isPublished,
  } = body || {}

  const normalizedTitle = title !== undefined ? String(title).trim() : ''
  const normalizedTitleAm = titleAm !== undefined ? String(titleAm).trim() : ''
  const normalizedContent = content !== undefined ? String(content) : ''
  const normalizedContentAm = contentAm !== undefined ? String(contentAm) : ''

  if (!normalizedTitle && !normalizedTitleAm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Story title is required in English or Amharic.',
    })
  }

  if (!normalizedContent && !normalizedContentAm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Story content is required in English or Amharic.',
    })
  }

  // Generate unique slug. Amharic-only titles slugify to an empty string, so
  // fall back to a timestamp-based slug in that case.
  let slug = slugify(normalizedTitle || normalizedTitleAm) || `story-${Date.now().toString(36)}`
  const existing = await prisma.blogPost.findUnique({ where: { slug } })
  if (existing) {
    slug = `${slug}-${Date.now().toString(36)}`
  }

  const post = await prisma.blogPost.create({
    data: {
      title: normalizedTitle,
      titleAm: normalizedTitleAm,
      slug,
      category: category ? String(category).trim() : 'MAKING BALEZAF',
      categoryAm: categoryAm ? String(categoryAm).trim() : '',
      excerpt: excerpt ? String(excerpt).trim() : null,
      excerptAm: excerptAm ? String(excerptAm).trim() : null,
      content: normalizedContent,
      contentAm: normalizedContentAm || null,
      imageUrl: imageUrl ? String(imageUrl).trim() : null,
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      authorId: user.userId,
    },
    include: {
      author: {
        select: {
          id: true,
          fullName: true,
        },
      },
    },
  })

  return {
    success: true,
    data: post,
  }
})
