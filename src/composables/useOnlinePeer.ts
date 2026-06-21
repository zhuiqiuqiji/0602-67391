import { ref, onUnmounted } from 'vue'

export type PeerMessageType = 'join-room' | 'player-ready' | 'jump-result' | 'start-match' | 'rematch'

export interface PeerMessage {
  type: PeerMessageType
  roomId: string
  senderId: string
  payload?: unknown
}

export interface JumpResultPayload {
  round: number
  distance: number | null
  isFoul: boolean
  wind: number
}

export interface PlayerInfo {
  id: string
  name: string
  ready: boolean
}

export interface StartMatchPayload {
  players: PlayerInfo[]
}

const CHANNEL_NAME = 'long-jump-online-peer'

export function useOnlinePeer() {
  const channel = ref<BroadcastChannel | null>(null)
  const peerId = ref(crypto.randomUUID())
  const roomId = ref<string | null>(null)
  const connected = ref(false)
  const players = ref<PlayerInfo[]>([])

  const handlers = new Map<PeerMessageType, Set<(msg: PeerMessage) => void>>()

  const onMessage = (event: MessageEvent<PeerMessage>) => {
    const msg = event.data
    if (msg.roomId !== roomId.value) return
    if (msg.senderId === peerId.value) return

    const typeHandlers = handlers.get(msg.type)
    if (typeHandlers) {
      typeHandlers.forEach((fn) => fn(msg))
    }
  }

  const join = (id: string) => {
    leave()

    roomId.value = id
    channel.value = new BroadcastChannel(CHANNEL_NAME)
    channel.value.addEventListener('message', onMessage)
    connected.value = true

    const msg: PeerMessage = {
      type: 'join-room',
      roomId: id,
      senderId: peerId.value,
      payload: { id: peerId.value, name: 'Player ' + peerId.value.slice(0, 4), ready: false } as PlayerInfo,
    }
    channel.value.postMessage(msg)
  }

  const leave = () => {
    if (channel.value) {
      channel.value.removeEventListener('message', onMessage)
      channel.value.close()
      channel.value = null
    }
    roomId.value = null
    connected.value = false
    players.value = []
  }

  const send = (type: PeerMessageType, payload?: unknown) => {
    if (!channel.value || !roomId.value) return

    const msg: PeerMessage = {
      type,
      roomId: roomId.value,
      senderId: peerId.value,
      payload,
    }
    channel.value.postMessage(msg)
  }

  const on = (type: PeerMessageType, handler: (msg: PeerMessage) => void) => {
    if (!handlers.has(type)) {
      handlers.set(type, new Set())
    }
    handlers.get(type)!.add(handler)

    return () => {
      handlers.get(type)?.delete(handler)
    }
  }

  const off = (type: PeerMessageType, handler: (msg: PeerMessage) => void) => {
    handlers.get(type)?.delete(handler)
  }

  const sendReady = (ready: boolean) => {
    send('player-ready', { id: peerId.value, name: 'Player ' + peerId.value.slice(0, 4), ready } as PlayerInfo)
  }

  const sendJumpResult = (result: JumpResultPayload) => {
    send('jump-result', result)
  }

  const sendStartMatch = (matchPlayers: PlayerInfo[]) => {
    send('start-match', { players: matchPlayers } as StartMatchPayload)
  }

  const sendRematch = () => {
    send('rematch')
  }

  onUnmounted(() => {
    leave()
    handlers.clear()
  })

  return {
    peerId,
    roomId,
    connected,
    players,
    join,
    leave,
    send,
    on,
    off,
    sendReady,
    sendJumpResult,
    sendStartMatch,
    sendRematch,
  }
}