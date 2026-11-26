const DATABASE_NAME = 'canvas-rpg-storage';
const STORE_NAME = 'entries';

export class IndexedDBStorage {
  private _database: Promise<IDBDatabase> | null = null;

  async getLength(): Promise<number> {
    return this._request('readonly', (store) => store.count());
  }

  async clear(): Promise<void> {
    await this._request('readwrite', (store) => store.clear());
  }

  async getItem(key: string): Promise<string | null> {
    const value: unknown = await this._request('readonly', (store) => store.get(key));
    if (value === undefined) {
      return null;
    }
    if (typeof value !== 'string') {
      throw new Error(`Storage: value for "${key}" in IndexedDB is not a string.`);
    }
    return value;
  }

  async key(index: number): Promise<string | null> {
    const keys = await this._request('readonly', (store) => store.getAllKeys());
    const key = keys[index >>> 0];
    if (key === undefined) {
      return null;
    }
    if (typeof key !== 'string') {
      throw new Error('Storage: IndexedDB contains a non-string key.');
    }
    return key;
  }

  async removeItem(key: string): Promise<void> {
    await this._request('readwrite', (store) => store.delete(key));
  }

  async setItem(key: string, value: string): Promise<void> {
    await this._request('readwrite', (store) => store.put(value, key));
  }

  private _openDatabase(): Promise<IDBDatabase> {
    if (this._database) {
      return this._database;
    }

    const opening = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, 1);
      let blocked = false;

      request.onupgradeneeded = (): void => {
        request.result.createObjectStore(STORE_NAME);
      };
      request.onblocked = (): void => {
        blocked = true;
        reject(new Error('Storage: opening IndexedDB was blocked by another connection.'));
      };
      request.onerror = (): void => {
        reject(request.error ?? new Error('Storage: failed to open IndexedDB.'));
      };
      request.onsuccess = (): void => {
        const database = request.result;
        if (blocked) {
          database.close();
          return;
        }
        database.onversionchange = (): void => {
          database.close();
          this._database = null;
        };
        resolve(database);
      };
    });

    this._database = opening.catch((error: unknown) => {
      this._database = null;
      throw error;
    });
    return this._database;
  }

  private async _request<T>(
    mode: IDBTransactionMode,
    createRequest: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const database = await this._openDatabase();
    return new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode);
      const request = createRequest(transaction.objectStore(STORE_NAME));

      transaction.oncomplete = (): void => {
        resolve(request.result);
      };
      transaction.onabort = (): void => {
        reject(transaction.error ?? request.error ?? new Error('Storage: IndexedDB transaction aborted.'));
      };
    });
  }
}
