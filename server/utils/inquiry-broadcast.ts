import type { Peer } from 'crossws'

const globalState = globalThis as typeof globalThis & {
  __balezafInquiryPeers?: Set<Peer>
}

const peers = (globalState.__balezafInquiryPeers ||= new Set<Peer>())

export function addInquiryPeer(peer: Peer) {
  peers.add(peer)
}

export function removeInquiryPeer(peer: Peer) {
  peers.delete(peer)
}

function broadcastEvent(type: string, data: Record<string, unknown>) {
  const payload = JSON.stringify({
    type,
    data,
    sentAt: new Date().toISOString(),
  })

  for (const peer of peers) {
    try {
      peer.send(payload)
    } catch {
      peers.delete(peer)
    }
  }
}

export function broadcastNewInquiry(inquiry: Record<string, unknown>) {
  broadcastEvent('inquiry:new', inquiry)
}

export function broadcastNewApplication(application: Record<string, unknown>) {
  broadcastEvent('application:new', application)
}
