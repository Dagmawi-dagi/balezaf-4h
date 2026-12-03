import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Post ID is required.',
    })
  }

  const existing = await prisma.blogPost.findUnique({
    where: { id },
  })

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Blog post not found.',
    })
  }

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

  const nextTitle = title !== undefined ? String(title).trim() : existing.title
  const nextTitleAm = titleAm !== undefined ? String(titleAm).trim() : existing.titleAm
  const nextContent = content !== undefined ? String(content) : existing.content
  const nextContentAm = contentAm !== undefined ? String(contentAm) : (existing.contentAm || '')

  if (!nextTitle && !nextTitleAm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Story title is required in English or Amharic.',
    })
  }

  if (!nextContent && !nextContentAm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Story content is required in English or Amharic.',
    })
  }

  const updated = await prisma.blogPost.update({
    where: { id },
    data: {
      ...(title !== undefined && { title: String(title).trim() }),
      ...(titleAm !== undefined && { titleAm: String(titleAm).trim() }),
      ...(category !== undefined && { category: String(category).trim() }),
      ...(categoryAm !== undefined && { categoryAm: String(categoryAm).trim() }),
      ...(excerpt !== undefined && { excerpt: excerpt ? String(excerpt).trim() : null }),
      ...(excerptAm !== undefined && { excerptAm: excerptAm ? String(excerptAm).trim() : null }),
      ...(content !== undefined && { content: String(content) }),
      ...(contentAm !== undefined && { contentAm: contentAm ? String(contentAm) : null }),
      ...(imageUrl !== undefined && { imageUrl: imageUrl ? String(imageUrl).trim() : null }),
      ...(isPublished !== undefined && { isPublished: Boolean(isPublished) }),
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
    data: updated,
  }
})
