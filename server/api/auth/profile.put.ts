import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAuth } from '../../utils/auth'

// Client-side compression keeps avatars small, but enforce a hard ceiling so a
// malformed request cannot store an arbitrarily large value in PostgreSQL.
const MAX_AVATAR_CHARS = 2_500_000

export default defineEventHandler(async (event) => {
  const tokenUser = requireAuth(event)
  const body = await readBody(event)
  const rawAvatar = body?.avatar

  if (rawAvatar !== undefined && rawAvatar !== null && typeof rawAvatar !== 'string') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Avatar must be an image data URL, a URL, or null.',
    })
  }

  const avatar = typeof rawAvatar === 'string' ? rawAvatar.trim() : null

  if (avatar) {
    const isDataImage = /^data:image\/[a-z0-9.+-]+;base64,/i.test(avatar)
    const isRemoteOrLocal = /^https?:\/\//i.test(avatar) || avatar.startsWith('/')

    if (!isDataImage && !isRemoteOrLocal) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Avatar must be an image data URL, a URL, or null.',
      })
    }

    if (avatar.length > MAX_AVATAR_CHARS) {
      throw createError({
        statusCode: 413,
        statusMessage: 'The profile picture is too large. Please choose a smaller image.',
      })
    }
  }

  const user = await prisma.user.update({
    where: { id: tokenUser.userId },
    data: { avatar: avatar || null },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      avatar: true,
      createdAt: true,
    },
  })

  return {
    success: true,
    user,
  }
})
