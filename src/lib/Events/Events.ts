import type { GameObject } from '../GameObject';
import type { EventCallback, Listener, ListenerIndex } from './events.types';

function createEvents(): Readonly<{
  emit: <T>(eventName: string, value?: T) => void;
  on: <T>(eventName: string, caller: GameObject, callback: EventCallback<T>) => number;
  off: (id: number) => void;
  unsubscribe: (caller: GameObject) => void;
  clear: () => void;
}> {
  const listenersByEvent = new Map<string, Map<number, Listener>>();
  const listenerIndex = new Map<number, ListenerIndex>();
  const listenersByCaller = new Map<GameObject, Set<number>>();
  let nextId = 0;

  return {
    emit<T>(eventName: string, value?: T): void {
      const listeners = listenersByEvent.get(eventName);
      if (!listeners) {
        return;
      }

      // Safe snapshot in case a callback unsubscribes during emit
      for (const listener of Array.from(listeners.values())) {
        listener.callback(value);
      }
    },

    on<T>(eventName: string, caller: GameObject, callback: EventCallback<T>): number {
      const id = ++nextId;
      const listener: Listener<T> = { id, caller, callback };

      let byEvent = listenersByEvent.get(eventName);

      if (!byEvent) {
        byEvent = new Map<number, Listener>();
        listenersByEvent.set(eventName, byEvent);
      }
      byEvent.set(id, listener as Listener);

      listenerIndex.set(id, { eventName, caller });

      let byCaller = listenersByCaller.get(caller);

      if (!byCaller) {
        byCaller = new Set<number>();
        listenersByCaller.set(caller, byCaller);
      }
      byCaller.add(id);

      return id;
    },

    off(id: number): void {
      const listener = listenerIndex.get(id);
      if (!listener) {
        return;
      }

      const byEvent = listenersByEvent.get(listener.eventName);
      byEvent?.delete(id);
      if (byEvent?.size === 0) {
        listenersByEvent.delete(listener.eventName);
      }

      const byCaller = listenersByCaller.get(listener.caller);
      byCaller?.delete(id);
      if (byCaller?.size === 0) {
        listenersByCaller.delete(listener.caller);
      }

      listenerIndex.delete(id);
    },

    unsubscribe(caller: GameObject): void {
      const ids = listenersByCaller.get(caller);
      if (!ids) {
        return;
      }

      for (const id of ids) {
        const listener = listenerIndex.get(id);
        if (!listener) {
          continue;
        }

        const byEvent = listenersByEvent.get(listener.eventName);
        byEvent?.delete(id);
        if (byEvent?.size === 0) {
          listenersByEvent.delete(listener.eventName);
        }

        listenerIndex.delete(id);
      }

      listenersByCaller.delete(caller);
    },

    clear(): void {
      listenersByEvent.clear();
      listenerIndex.clear();
      listenersByCaller.clear();
      nextId = 0;
    },
  } as const;
}

export const Events = createEvents();
