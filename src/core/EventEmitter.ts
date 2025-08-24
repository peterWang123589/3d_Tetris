export type EventCallback<T = any> = (data: T) => void

export class EventEmitter<Events extends Record<string, any> = Record<string, any>> {
  private events: Map<keyof Events, Set<EventCallback>> = new Map()

  on<K extends keyof Events>(event: K, callback: EventCallback<Events[K]>): void {
    if (!this.events.has(event)) {
      this.events.set(event, new Set())
    }
    this.events.get(event)!.add(callback)
  }

  off<K extends keyof Events>(event: K, callback: EventCallback<Events[K]>): void {
    const callbacks = this.events.get(event)
    if (callbacks) {
      callbacks.delete(callback)
      if (callbacks.size === 0) {
        this.events.delete(event)
      }
    }
  }

  emit<K extends keyof Events>(event: K, data: Events[K]): void {
    const callbacks = this.events.get(event)
    if (callbacks) {
      callbacks.forEach(callback => callback(data))
    }
  }

  once<K extends keyof Events>(event: K, callback: EventCallback<Events[K]>): void {
    const onceCallback = (data: Events[K]) => {
      callback(data)
      this.off(event, onceCallback)
    }
    this.on(event, onceCallback)
  }

  removeAllListeners(event?: keyof Events): void {
    if (event) {
      this.events.delete(event)
    } else {
      this.events.clear()
    }
  }
}