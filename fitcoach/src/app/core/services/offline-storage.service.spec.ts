import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OfflineStorageService } from './offline-storage.service';

describe('OfflineStorageService', () => {
  let service: OfflineStorageService;
  let queue: any[];
  let nextId: number;

  beforeEach(() => {
    service = new OfflineStorageService();
    queue = [];
    nextId = 1;

    const fakeDb = {
      add: vi.fn((_storeName: string, item: any) => {
        const saved = { ...item, id: nextId++ };
        queue.push(saved);
        return Promise.resolve(saved.id);
      }),
      get: vi.fn((_storeName: string, key: any) => Promise.resolve(queue.find((x) => x.userId === key || x.id === key))),
      getAll: vi.fn(() => Promise.resolve([...queue])),
      delete: vi.fn((_storeName: string, id: any) => {
        queue = queue.filter((x) => x.id !== id);
        return Promise.resolve();
      }),
      put: vi.fn((_storeName: string, item: any) => {
        const idx = queue.findIndex((x) => (item.id !== undefined && x.id === item.id) || (item.userId !== undefined && x.userId === item.userId));
        if (idx >= 0) queue[idx] = { ...item };
        else queue.push({ ...item });
        return Promise.resolve(item.id ?? item.userId);
      }),
    };

    vi.spyOn(service as any, 'getDB').mockResolvedValue(fakeDb);
  });

  it('should evict oldest telemetry_batch instead of oldest workout_session when queue reaches 100 items', async () => {
    // El ítem más antiguo es un workout_session; los 99 restantes son telemetry_batch
    queue.push({ id: nextId++, type: 'workout_session', timestamp: 1, payload: { workout: { id: 'w-oldest' } } });
    for (let i = 2; i <= 100; i++) {
      queue.push({ id: nextId++, type: 'telemetry_batch', timestamp: i, payload: [] });
    }

    await service.addItem('sync_queue', {
      type: 'telemetry_batch',
      timestamp: 101,
      payload: [{ event_name: 'new' }],
    });

    expect(queue.some((i) => i.payload?.workout?.id === 'w-oldest')).toBe(true);
    // Se expulsó el telemetry_batch más antiguo (timestamp 2), no el workout_session (timestamp 1)
    expect(queue.some((i) => i.timestamp === 2)).toBe(false);
    expect(queue.length).toBe(100);
  });

  it('should drop incoming telemetry_batch and keep all workouts if all 100 items are workout_session', async () => {
    for (let i = 1; i <= 100; i++) {
      queue.push({ id: nextId++, type: 'workout_session', timestamp: i, payload: { workout: { id: `w-${i}` } } });
    }

    const res = await service.addItem('sync_queue', {
      type: 'telemetry_batch',
      timestamp: 101,
      payload: [],
    });

    expect(res).toBeNull();
    expect(queue.length).toBe(100);
    expect(queue.every((i) => i.type === 'workout_session')).toBe(true);
  });

  it('should allow exceeding 100 items rather than evicting an existing workout_session', async () => {
    for (let i = 1; i <= 100; i++) {
      queue.push({ id: nextId++, type: 'workout_session', timestamp: i, payload: { workout: { id: `w-${i}` } } });
    }

    await service.addItem('sync_queue', {
      type: 'workout_session',
      timestamp: 101,
      payload: { workout: { id: 'w-101' } },
    });

    expect(queue.length).toBe(101);
    expect(queue.some((i) => i.payload.workout.id === 'w-1')).toBe(true);
    expect(queue.some((i) => i.payload.workout.id === 'w-101')).toBe(true);
  });

  it('should read and write progression_cache snapshots without affecting sync_queue', async () => {
    await service.updateItem('progression_cache', {
      userId: 'u-1',
      cachedAt: 123456,
      snapshot: { rank: { xpTotal: 1500 } },
    });

    const loaded = await service.getItem('progression_cache', 'u-1');
    expect(loaded?.snapshot?.rank?.xpTotal).toBe(1500);
  });
});

