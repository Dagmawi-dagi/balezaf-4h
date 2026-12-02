import { brotliCompressSync, gzipSync } from 'node:zlib'
import { defineNitroPlugin } from 'nitropack/runtime'
import { getHeader } from 'h3'

const MIN_BYTES = 1024

const COMPRESSIBLE = /^(text\/|application\/(json|javascript|xml)|image\/svg\+xml)/i

function accepts(header: string, encoding: string) {
  for (const part of header.split(',')) {
    const [name, ...params] = part.trim().toLowerCase().split(';')
    if (name !== encoding) continue
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='))
    if (q && Number(q.slice(2)) === 0) return false
    return true
  }
  return false
}

/**
 * Nitro compresses static assets (with `compressPublicAssets`) but leaves SSR
 * HTML/JSON responses uncompressed on the node-server preset. Compressing them
 * here cuts the initial document and payload size roughly in half.
 */
async function bodyToBuffer(body: any): Promise<Buffer | null> {
  if (typeof body === 'string') return Buffer.from(body)
  if (body instanceof Uint8Array) return Buffer.from(body)
  if (body && typeof body.getReader === 'function') {
    const chunks: Uint8Array[] = []
    const reader = body.getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) chunks.push(value)
    }
    return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)))
  }
  return null
}

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:response', async (response, { event }) => {
    if (!response || !response.body) return
    if (event.method === 'HEAD') return

    const headers = (response.headers ||= {})
    if (headers['content-encoding'] || getHeader(event, 'content-encoding')) return

    const contentType = String(headers['content-type'] || getHeader(event, 'content-type') || '')
    if (!COMPRESSIBLE.test(contentType)) return

    const raw = await bodyToBuffer(response.body)
    if (!raw || raw.byteLength < MIN_BYTES) return

    const accept = String(getHeader(event, 'accept-encoding') || '')
    let compressed: Buffer
    let encoding: string

    if (accepts(accept, 'br')) {
      compressed = brotliCompressSync(raw)
      encoding = 'br'
    } else if (accepts(accept, 'gzip')) {
      compressed = gzipSync(raw)
      encoding = 'gzip'
    } else {
      return
    }

    response.body = compressed
    headers['content-encoding'] = encoding
    headers['content-length'] = String(compressed.byteLength)

    const vary = String(headers.vary || getHeader(event, 'vary') || '')
    headers.vary = /accept-encoding/i.test(vary)
      ? vary
      : vary
        ? `${vary}, Accept-Encoding`
        : 'Accept-Encoding'
  })
})
