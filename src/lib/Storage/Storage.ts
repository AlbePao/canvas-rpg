import { IndexedDBStorage } from './IndexedDBStorage';
import { STORAGE_BACKEND } from './storage.constants';
import type { StorageBackend } from './storage.types';

function createStorage(): Readonly<{
  length: Promise<number>;
  clear: () => Promise<void>;
  getItem: (key: string) => Promise<string | null>;
  key: (index: number) => Promise<string | null>;
  removeItem: (key: string) => Promise<void>;
  setItem: (key: string, value: string) => Promise<void>;
}> {
  const indexedDB = new IndexedDBStorage();
  const backend: StorageBackend = STORAGE_BACKEND;

  const getLength = async (): Promise<number> =>
    backend === 'indexedDB' ? indexedDB.getLength() : window[backend].length;

  return {
    get length(): Promise<number> {
      return getLength();
    },

    async clear(): Promise<void> {
      if (backend === 'indexedDB') {
        return indexedDB.clear();
      }
      window[backend].clear();
    },

    async getItem(key: string): Promise<string | null> {
      return backend === 'indexedDB' ? indexedDB.getItem(key) : window[backend].getItem(key);
    },

    async key(index: number): Promise<string | null> {
      return backend === 'indexedDB' ? indexedDB.key(index) : window[backend].key(index);
    },

    async removeItem(key: string): Promise<void> {
      if (backend === 'indexedDB') {
        return indexedDB.removeItem(key);
      }
      window[backend].removeItem(key);
    },

    async setItem(key: string, value: string): Promise<void> {
      if (backend === 'indexedDB') {
        return indexedDB.setItem(key, value);
      }
      window[backend].setItem(key, value);
    },
  } as const;
}

export const Storage = createStorage();
