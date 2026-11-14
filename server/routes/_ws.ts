import { defineWebSocketHandler } from 'h3'
import { verifyUserToken, type TokenPayload } from '../utils/jwt'
import { addInquiryPeer, removeInquiryPeer } from '../utils/inquiry-broadcast'

function readCookie(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined

  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=')
    if (separator === -1) continue

    const key = part.slice(0, separator).trim()
    if (key === name) {
      return decodeURIComponent(part.slice(separator + 1).trim())
    }
  }

  return undefined
}

function adminFromRequest(request: { headers: Headers }): TokenPayload | null {
  const token = readCookie(request.headers.get('cookie'), 'balezaf_token')
  if (!token) return null

  const user = verifyUserToken(token)
  return user?.role === 'ADMIN' ? user : null
}

export default defineWebSocketHandler({
  upgrade(request) {
    if (!adminFromRequest(request)) {
      return new Response('Unauthorized', { status: 401 })
    }
  },

  open(peer) {
    if (!adminFromRequest(peer.request)) {
      peer.close(4401, 'Unauthorized')
      return
    }

    addInquiryPeer(peer)
    peer.send(JSON.stringify({ type: 'connected', at: new Date().toISOString() }))
  },

  close(peer) {
    removeInquiryPeer(peer)
  },

  error(peer) {
    removeInquiryPeer(peer)
  },
})
