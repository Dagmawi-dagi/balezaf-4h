import { defineEventHandler, getRouterParam, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { removeStoredFile } from '../../utils/uploads'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Application ID is required.',
    })
  }

  const existing = await prisma.vacancyApplication.findUnique({
    where: { id },
    include: {
      files: {
        select: { storedName: true },
      },
    },
  })

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Application not found.',
    })
  }

  await prisma.vacancyApplication.delete({
    where: { id },
  })

  await Promise.all(existing.files.map((file) => removeStoredFile(file.storedName)))

  return {
    success: true,
    message: 'Application removed successfully.',
  }
})
