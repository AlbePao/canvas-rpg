import { Singleton } from '../Singleton';
import { IndexedDBStorage } from './IndexedDBStorage';
import { STORAGE_BACKEND } from './storage.constants';
import type { StorageBackend } from './storage.types';

class StorageSingleton extends Singleton<StorageSingleton>() {
  private readonly _indexedDB = new IndexedDBStorage();
  private readonly _backend: StorageBackend = STORAGE_BACKEND;

  get length(): Promise<number> {
    return this._getLength();
  }

  private async _getLength(): Promise<number> {
    return this._backend === 'indexedDB' ? this._indexedDB.getLength() : window[this._backend].length;
  }

  async clear(): Promise<void> {
    if (this._backend === 'indexedDB') {
      return this._indexedDB.clear();
    }
    window[this._backend].clear();
  }

  async getItem(key: string): Promise<string | null> {
    return this._backend === 'indexedDB' ? this._indexedDB.getItem(key) : window[this._backend].getItem(key);
  }

  async key(index: number): Promise<string | null> {
    return this._backend === 'indexedDB' ? this._indexedDB.key(index) : window[this._backend].key(index);
  }

  async removeItem(key: string): Promise<void> {
    if (this._backend === 'indexedDB') {
      return this._indexedDB.removeItem(key);
    }
    window[this._backend].removeItem(key);
  }

  async setItem(key: string, value: string): Promise<void> {
    if (this._backend === 'indexedDB') {
      return this._indexedDB.setItem(key, value);
    }
    window[this._backend].setItem(key, value);
  }
}

export const Storage = StorageSingleton.getInstance();
