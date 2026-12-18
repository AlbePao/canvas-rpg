import type { GameObject } from '../GameObject';
import type { EventCallback, ListenerIndex } from './events.types';

function createEvents(): Readonly<{
  emit: <T>(eventName: string, value?: T) => void;
  on: <T>(eventName: string, caller: GameObject, callback: EventCallback<T>) => number;
  once: <T>(
    eventName: string,
    caller: GameObject,
    matches: (value: T) => boolean,
    callback: EventCallback<T>,
  ) => number;
  off: (id: number) => void;
  unsubscribe: (caller: GameObject) => void;
  clear: () => void;
}> {
  const listenersByEvent = new Map<string, Map<number, EventCallback<unknown>>>();
  const listenerIndex = new Map<number, ListenerIndex>();
  const listenersByCaller = new Map<GameObject, Set<number>>();
  let nextId = 0;

  function on<T>(eventName: string, caller: GameObject, callback: EventCallback<T>): number {
    const id = ++nextId;

    let byEvent = listenersByEvent.get(eventName);

    if (!byEvent) {
      byEvent = new Map();
      listenersByEvent.set(eventName, byEvent);
    }
    byEvent.set(id, callback as EventCallback<unknown>);

    listenerIndex.set(id, { eventName, caller });

    let byCaller = listenersByCaller.get(caller);

    if (!byCaller) {
      byCaller = new Set<number>();
      listenersByCaller.set(caller, byCaller);
    }
    byCaller.add(id);

    return id;
  }

  function off(id: number): void {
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
  }

  return {
    emit<T>(eventName: string, value?: T): void {
      const listeners = listenersByEvent.get(eventName);
      if (!listeners) {
        return;
      }

      for (const callback of Array.from(listeners.values())) {
        callback(value);
      }
    },

    on,
    off,

    once<T>(eventName: string, caller: GameObject, matches: (value: T) => boolean, callback: EventCallback<T>): number {
      const id = on(eventName, caller, (value: T) => {
        if (listenerIndex.has(id) && matches(value)) {
          off(id);
          callback(value);
        }
      });
      return id;
    },

    unsubscribe(caller: GameObject): void {
      for (const id of listenersByCaller.get(caller) ?? []) {
        off(id);
      }
    },

    clear(): void {
      listenersByEvent.clear();
      listenerIndex.clear();
      listenersByCaller.clear();
    },
  } as const;
}

export const Events = createEvents();
