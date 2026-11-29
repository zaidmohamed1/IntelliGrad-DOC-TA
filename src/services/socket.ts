import { io, type Socket } from 'socket.io-client'
import type { ChannelId, DoctorTAMessage, Meeting, Message, Notification, Task } from '../data/models'

export interface SocketChatPayload {
  teamId: string
  channel: ChannelId
  message: Message
}

export interface SocketDirectMessagePayload {
  contactId: string
  /** Same on both sides of the chat (see conversationIdOf in data/privateChats.ts). */
  conversationId?: string
  message: DoctorTAMessage
}

export interface SocketTaskUpdatePayload {
  taskId?: string
  patch?: Partial<Task>
  task?: Task
}

export interface SocketMeetingUpdatePayload {
  meetingId?: string
  patch?: Partial<Meeting>
  meeting?: Meeting
}

export interface ServerToClientEvents {
  'chat:message': (payload: SocketChatPayload) => void
  'message:new': (payload: SocketDirectMessagePayload) => void
  'notification:new': (notification: Notification) => void
  'task:created': (task: Task) => void
  'task:updated': (payload: SocketTaskUpdatePayload | Task) => void
  'meeting:created': (meeting: Meeting) => void
  'meeting:updated': (payload: SocketMeetingUpdatePayload | Meeting) => void
}

export interface ClientToServerEvents {
  'team:join': (teamId: string) => void
  'team:leave': (teamId: string) => void
  'chat:message': (payload: SocketChatPayload) => void
  'message:new': (payload: SocketDirectMessagePayload) => void
  'notification:new': (notification: Notification) => void
  'task:created': (task: Task) => void
  'task:updated': (payload: SocketTaskUpdatePayload | Task) => void
  'meeting:created': (meeting: Meeting) => void
  'meeting:updated': (payload: SocketMeetingUpdatePayload | Meeting) => void
}

type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>

let socketInstance: AppSocket | null = null

export function getSocketUrl(): string | undefined {
  const url = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL
  return typeof url === 'string' && url.trim().length > 0 ? url.trim() : undefined
}

export function getSocket(): AppSocket | null {
  return socketInstance
}

export function connectSocket(auth?: { userId?: string; email?: string; role?: string | null }): AppSocket | null {
  const url = getSocketUrl()
  if (!url) return null

  if (!socketInstance) {
    socketInstance = io(url, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      withCredentials: true,
      auth,
    })
  } else if (auth) {
    socketInstance.auth = auth
  }

  if (!socketInstance.connected) {
    socketInstance.connect()
  }
  return socketInstance
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect()
    socketInstance = null
  }
}

export function emitSocketEvent<E extends keyof ClientToServerEvents>(
  event: E,
  ...args: Parameters<ClientToServerEvents[E]>
) {
  if (socketInstance?.connected) {
    socketInstance.emit(event, ...args)
  }
}
