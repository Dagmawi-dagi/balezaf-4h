import { loadEnv } from './env'
import jwt from 'jsonwebtoken'

loadEnv()

const configuredSecret = process.env.JWT_SECRET?.trim()

if (!configuredSecret && process.env.NODE_ENV === 'production') {
  throw new Error(
    'JWT_SECRET is required in production. Set a long, random value in the server environment.'
  )
}

if (!configuredSecret) {
  console.warn(
    '[auth] JWT_SECRET is not set. Using a development-only secret. Set JWT_SECRET before deploying.'
  )
}

const JWT_SECRET = configuredSecret || 'balezaf-development-only-secret'

export interface TokenPayload {
  userId: string
  email: string
  role: string
  fullName: string
}

export function signUserToken(payload: TokenPayload, expiresIn: string | number = '7d'): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn } as jwt.SignOptions)
}

export function verifyUserToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload
  } catch {
    return null
  }
}
