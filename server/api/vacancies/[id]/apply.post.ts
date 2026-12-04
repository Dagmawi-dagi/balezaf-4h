import { defineEventHandler, getRouterParam, readMultipartFormData, readBody, createError } from 'h3'
import { prisma } from '../../../utils/prisma'
import { broadcastNewApplication } from '../../../utils/inquiry-broadcast'
import {
  MAX_FILES_PER_APPLICATION,
  MAX_TOTAL_UPLOAD_BYTES,
  removeStoredFile,
  saveUploadedFile,
  type PendingUpload,
  type SavedUpload,
} from '../../../utils/uploads'
import { serializeApplication } from '../../../utils/content'

export default defineEventHandler(async (event) => {
  const routerVacancyId = getRouterParam(event, 'id')
  const contentType = event.node.req.headers['content-type'] || ''

  let vacancyId = routerVacancyId
  let fullName = ''
  let email = ''
  let phoneNumber = ''
  let gender = ''
  let workExperience = ''
  let languages: string[] = []
  let skills: string[] = []
  let workExperienceInformation: any = []
  let uploadedFiles: string[] = []
  let resumeUrl = ''
  let coverLetter = ''
  const pendingUploads: PendingUpload[] = []

  if (contentType.includes('multipart/form-data')) {
    const parts = await readMultipartFormData(event)
    if (parts) {
      for (const part of parts) {
        const name = part.name
        if (name === 'vacancyId' && !vacancyId) {
          vacancyId = part.data.toString('utf-8')
        } else if (name === 'application_form') {
          try {
            const parsed = JSON.parse(part.data.toString('utf-8'))
            fullName = parsed.fullName || ''
            email = parsed.email || ''
            phoneNumber = parsed.phoneNumber || ''
            gender = parsed.gender || ''
            workExperience = parsed.workExperience || ''
            languages = Array.isArray(parsed.languages) ? parsed.languages : (parsed.languages ? [parsed.languages] : [])
            skills = Array.isArray(parsed.skill) ? parsed.skill : (parsed.skill ? [parsed.skill] : [])
            workExperienceInformation = parsed.workExperienceInformation || []
          } catch (e) {
            console.warn('Failed to parse application_form JSON:', e)
          }
        } else if (name === 'uploaded_files') {
          if (part.filename) {
            if (pendingUploads.length >= MAX_FILES_PER_APPLICATION) {
              throw createError({
                statusCode: 400,
                statusMessage: `You can upload at most ${MAX_FILES_PER_APPLICATION} files.`,
              })
            }
            pendingUploads.push({
              filename: part.filename,
              data: part.data,
              mimeType: part.type,
            })
          }
        } else if (name === 'fullName') {
          fullName = part.data.toString('utf-8')
        } else if (name === 'email') {
          email = part.data.toString('utf-8')
        } else if (name === 'phoneNumber' || name === 'phone') {
          phoneNumber = part.data.toString('utf-8')
        } else if (name === 'resumeUrl') {
          resumeUrl = part.data.toString('utf-8')
        } else if (name === 'coverLetter') {
          coverLetter = part.data.toString('utf-8')
        }
      }
    }
  } else {
    // JSON body
    const body = await readBody(event)
    if (body) {
      if (body.vacancyId && !vacancyId) vacancyId = body.vacancyId
      fullName = body.fullName || ''
      email = body.email || ''
      phoneNumber = body.phoneNumber || body.phone || ''
      gender = body.gender || ''
      workExperience = body.workExperience || ''
      languages = Array.isArray(body.languages) ? body.languages : (body.languages ? [body.languages] : [])
      skills = Array.isArray(body.skill || body.skills) ? (body.skill || body.skills) : []
      workExperienceInformation = body.workExperienceInformation || []
      uploadedFiles = Array.isArray(body.uploaded_files) ? body.uploaded_files : (body.uploadedFiles || [])
      resumeUrl = body.resumeUrl || ''
      coverLetter = body.coverLetter || ''
    }
  }

  if (!vacancyId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Vacancy ID is required.',
    })
  }

  // Ensure vacancy exists and is OPEN
  const vacancy = await prisma.vacancy.findUnique({
    where: { id: vacancyId },
  })

  if (!vacancy) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Job vacancy not found.',
    })
  }

  if (vacancy.status !== 'OPEN') {
    throw createError({
      statusCode: 400,
      statusMessage: 'This job vacancy is no longer accepting applications.',
    })
  }

  if (!fullName) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Full name is required.',
    })
  }

  if (!phoneNumber && !email) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Phone number or email is required.',
    })
  }

  const totalUploadBytes = pendingUploads.reduce((total, upload) => total + upload.data.length, 0)
  if (totalUploadBytes > MAX_TOTAL_UPLOAD_BYTES) {
    throw createError({
      statusCode: 413,
      statusMessage: 'The combined size of uploaded files must not exceed 25 MB.',
    })
  }

  const savedUploads: SavedUpload[] = []

  try {
    for (const upload of pendingUploads) {
      savedUploads.push(await saveUploadedFile(upload))
    }

    const application = await prisma.vacancyApplication.create({
      data: {
        vacancyId,
        fullName: String(fullName).trim(),
        email: email ? String(email).trim().toLowerCase() : null,
        phone: phoneNumber ? String(phoneNumber).trim() : null,
        phoneNumber: phoneNumber ? String(phoneNumber).trim() : null,
        gender: gender ? String(gender).trim() : null,
        workExperience: workExperience ? String(workExperience).trim() : null,
        languages,
        skills,
        workExperienceInformation: workExperienceInformation ? workExperienceInformation : undefined,
        uploadedFiles: savedUploads.length > 0
          ? savedUploads.map((file) => file.originalName)
          : uploadedFiles,
        files: savedUploads.length > 0
          ? {
              create: savedUploads.map((file) => ({
                originalName: file.originalName,
                storedName: file.storedName,
                mimeType: file.mimeType,
                size: file.size,
              })),
            }
          : undefined,
        resumeUrl: resumeUrl ? String(resumeUrl).trim() : null,
        coverLetter: coverLetter ? String(coverLetter).trim() : null,
        status: 'PENDING',
      },
      include: {
        vacancy: {
          select: {
            id: true,
            title: true,
            team: true,
            company: true,
          },
        },
        files: true,
      },
    })

    broadcastNewApplication(application as unknown as Record<string, unknown>)

    return {
      success: true,
      message: 'Vacancy applied successfully!',
      data: serializeApplication(application),
    }
  } catch (error) {
    // Never leave orphaned files behind if saving the application failed.
    await Promise.all(savedUploads.map((file) => removeStoredFile(file.storedName)))
    throw error
  }
})
