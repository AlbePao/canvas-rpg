import { IndexedDBStorage } from './IndexedDBStorage';
import { STORAGE_BACKEND } from './storage.constants';
import type { StorageBackend } from './storage.types';

type StorageApi = Readonly<{
  length: Promise<number>;
  clear: () => Promise<void>;
  getItem: (key: string) => Promise<string | null>;
  key: (index: number) => Promise<string | null>;
  removeItem: (key: string) => Promise<void>;
  setItem: (key: string, value: string) => Promise<void>;
}>;

function createStorage(backend: StorageBackend): StorageApi {
  if (backend === 'indexedDB') {
    const adapter = new IndexedDBStorage();
    return {
      get length(): Promise<number> {
        return adapter.getLength();
      },
      clear: adapter.clear.bind(adapter),
      getItem: adapter.getItem.bind(adapter),
      key: adapter.key.bind(adapter),
      removeItem: adapter.removeItem.bind(adapter),
      setItem: adapter.setItem.bind(adapter),
    };
  }

  const run = <T>(operation: (storage: globalThis.Storage) => T): Promise<T> =>
    new Promise((resolve) => {
      resolve(operation(window[backend]));
    });

  return {
    get length(): Promise<number> {
      return run((storage) => storage.length);
    },

    clear(): Promise<void> {
      return run((storage) => {
        storage.clear();
      });
    },

    getItem(key: string): Promise<string | null> {
      return run((storage) => storage.getItem(key));
    },

    key(index: number): Promise<string | null> {
      return run((storage) => storage.key(index));
    },

    removeItem(key: string): Promise<void> {
      return run((storage) => {
        storage.removeItem(key);
      });
    },

    setItem(key: string, value: string): Promise<void> {
      return run((storage) => {
        storage.setItem(key, value);
      });
    },
  } as const;
}

export const Storage = createStorage(STORAGE_BACKEND);
