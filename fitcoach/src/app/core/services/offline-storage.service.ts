import { Injectable } from '@angular/core';
import { openDB, IDBPDatabase } from 'idb';

@Injectable({ providedIn: 'root' })
export class OfflineStorageService {
  private readonly DB_NAME = 'fitcoach_offline_db';
  private readonly DB_VERSION = 3;
  private readonly MAX_QUEUE_ITEMS = 100;
  private readonly MAX_CACHE_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

  private async getDB(): Promise<IDBPDatabase> {
    return openDB(this.DB_NAME, this.DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('sync_queue')) {
          db.createObjectStore('sync_queue', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('sync_dead_letter')) {
          db.createObjectStore('sync_dead_letter', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('workout_cache')) {
          db.createObjectStore('workout_cache', { keyPath: 'slug' });
        }
        if (!db.objectStoreNames.contains('progression_cache')) {
          db.createObjectStore('progression_cache', { keyPath: 'userId' });
        }
      },
    });
  }

  async addItem(storeName: string, item: any): Promise<any> {
    if (storeName === 'sync_queue') {
      const current = await this.getAll('sync_queue');
      if (current.length >= this.MAX_QUEUE_ITEMS) {
        // Nunca expulsar un entrenamiento por límite FIFO: solo evictar ítems no críticos (p. ej. telemetría)
        const nonCritical = current
          .filter((i) => i.type !== 'workout_session')
          .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

        if (nonCritical.length > 0) {
          await this.deleteItem('sync_queue', nonCritical[0].id);
        } else if (item.type !== 'workout_session') {
          // Si la cola está llena exclusivamente de entrenamientos, descartar la telemetría entrante
          console.warn('[OfflineStorage] sync_queue llena de entrenamientos; omitiendo ítem no crítico:', item.type);
          return null;
        }
        // Si tanto la cola como el ítem entrante son workout_session, permitir superar el límite antes que perder datos
      }
    }

    const db = await this.getDB();
    return db.add(storeName, { ...item, timestamp: item.timestamp || Date.now(), attempts: item.attempts || 0 });
  }

  async getAll(storeName: string): Promise<any[]> {
    const db = await this.getDB();
    return db.getAll(storeName);
  }

  async deleteItem(storeName: string, id: any): Promise<void> {
    const db = await this.getDB();
    await db.delete(storeName, id);
  }

  async getItem<T = any>(storeName: string, key: any): Promise<T | undefined> {
    const db = await this.getDB();
    return db.get(storeName, key);
  }

  async updateItem(storeName: string, item: any): Promise<any> {
    const db = await this.getDB();
    return db.put(storeName, item);
  }

  async cleanupCache(): Promise<void> {
    const items = await this.getAll('workout_cache');
    const now = Date.now();
    for (const item of items) {
      if (now - (item.cachedAt || 0) > this.MAX_CACHE_AGE_MS) {
        await this.deleteItem('workout_cache', item.slug);
      }
    }
  }
}
