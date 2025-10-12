import { Event, EventType } from './schemas'

type EventHandler = (event: Event) => void

class WebSocketClient {
  private ws: WebSocket | null = null
  private handlers: Map<EventType, Set<EventHandler>> = new Map()
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectTimeout: NodeJS.Timeout | null = null
  private url: string

  constructor(url?: string) {
    this.url = url || (typeof window !== 'undefined' 
      ? `ws://${window.location.hostname}:8000/api/events`
      : 'ws://localhost:8000/api/events')
  }

  connect() {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return
    }

    try {
      this.ws = new WebSocket(this.url)
      
      this.ws.onopen = () => {
        console.log('[WS] Connected')
        this.reconnectAttempts = 0
        
        // Send auth token if available
        const token = localStorage.getItem('forge_token')
        if (token) {
          this.send({ type: 'auth', token })
        }
      }

      this.ws.onmessage = (message) => {
        try {
          const event: Event = JSON.parse(message.data)
          this.handleEvent(event)
        } catch (error) {
          console.error('[WS] Failed to parse message:', error)
        }
      }

      this.ws.onerror = (error) => {
        console.error('[WS] Error:', error)
      }

      this.ws.onclose = () => {
        console.log('[WS] Disconnected')
        this.attemptReconnect()
      }
    } catch (error) {
      console.error('[WS] Connection failed:', error)
      this.attemptReconnect()
    }
  }

  private attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('[WS] Max reconnect attempts reached')
      return
    }

    this.reconnectAttempts++
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000)
    
    console.log(`[WS] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`)
    
    this.reconnectTimeout = setTimeout(() => {
      this.connect()
    }, delay)
  }

  disconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout)
    }
    
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }

  on(eventType: EventType, handler: EventHandler) {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set())
    }
    this.handlers.get(eventType)!.add(handler)
  }

  off(eventType: EventType, handler: EventHandler) {
    this.handlers.get(eventType)?.delete(handler)
  }

  private handleEvent(event: Event) {
    const handlers = this.handlers.get(event.type)
    if (handlers) {
      handlers.forEach(handler => handler(event))
    }
  }

  send(data: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data))
    }
  }

  subscribe(topics: string[]) {
    this.send({ type: 'subscribe', topics })
  }

  unsubscribe(topics: string[]) {
    this.send({ type: 'unsubscribe', topics })
  }
}

// Singleton instance
export const wsClient = typeof window !== 'undefined' ? new WebSocketClient() : null

// React hook for WebSocket
export function useWebSocket(eventType: EventType, handler: EventHandler) {
  if (typeof window === 'undefined') return

  const ws = wsClient
  
  if (!ws) return

  ws.on(eventType, handler)
  
  if (ws) {
    ws.connect()
  }

  return () => {
    if (ws) {
      ws.off(eventType, handler)
    }
  }
}

