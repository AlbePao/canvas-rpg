import type { GameObject } from '../GameObject';

export type EventCallback<T> = (value: T) => void;

export interface ListenerIndex {
  eventName: string;
  caller: GameObject;
}
