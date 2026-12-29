import { TestBed } from '@angular/core/testing';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SyncQueueService } from './sync-queue.service';
import { OfflineStorageService } from './offline-storage.service';

describe('SyncQueueService', () => {
  let service: SyncQueueService;
  let stores: Record<string, any[]>;
  let nextIds: Record<string, number>;
  let mockStorage: {
    addItem: ReturnType<typeof vi.fn>;
    getAll: ReturnType<typeof vi.fn>;
    deleteItem: ReturnType<typeof vi.fn>;
    updateItem: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    stores = {
      sync_queue: [],
      sync_dead_letter: [],
      workout_cache: [],
    };
    nextIds = {
      sync_queue: 1,
      sync_dead_letter: 1,
      workout_cache: 1,
    };

    mockStorage = {
      addItem: vi.fn((storeName: string, item: any) => {
        const list = stores[storeName] ?? (stores[storeName] = []);
        const id = nextIds[storeName]++;
        const saved = { ...item, id };
        list.push(saved);
        return Promise.resolve(id);
      }),
      getAll: vi.fn((storeName: string) => {
        return Promise.resolve((stores[storeName] ?? []).map((x) => ({ ...x })));
      }),
      deleteItem: vi.fn((storeName: string, id: any) => {
        stores[storeName] = (stores[storeName] ?? []).filter((item) => item.id !== id);
        return Promise.resolve();
      }),
      updateItem: vi.fn((storeName: string, item: any) => {
        const list = stores[storeName] ?? [];
        const idx = list.findIndex((x) => x.id === item.id);
        if (idx >= 0) {
          list[idx] = { ...item };
        } else {
          list.push({ ...item });
        }
        return Promise.resolve(item.id);
      }),
    };

    TestBed.configureTestingModule({
      providers: [
        SyncQueueService,
        { provide: OfflineStorageService, useValue: mockStorage },
      ],
    });

    service = TestBed.inject(SyncQueueService);
    vi.spyOn(service, 'hasAuthenticatedSession').mockResolvedValue(true);
  });

  afterEach(() => {
    vi.useRealTimers();
    service.ngOnDestroy();
  });

  it('should be created and report initial online status', () => {
    expect(service).toBeTruthy();
    expect(typeof service.isOnline()).toBe('boolean');
    expect(service.isSyncing()).toBe(false);
  });

  it('should enqueue workout_session with client-generated UUIDs when missing', async () => {
    const payload: any = {
      workout: { client_id: 'c-1', completed: true },
      sets: [{ exercise_name: 'Sentadilla', weight_kg: 100, reps_done: 5 }],
      xp: { daysXp: 10, setsXp: 1, progressXp: 0 },
    };

    vi.spyOn(service, 'checkConnectionDynamic').mockResolvedValue(false);

    await service.enqueue('workout_session', payload);

    expect(stores['sync_queue'].length).toBe(1);
    const queued = stores['sync_queue'][0];
    expect(queued.payload.workout.id).toBeTruthy();
    expect(queued.payload.sets[0].id).toBeTruthy();
    expect(service.pendingWorkoutsCount()).toBe(1);
  });

  it('should NEVER discard or move workout_session to dead-letter even after 4 failures', async () => {
    vi.spyOn(service, 'checkConnectionDynamic').mockResolvedValue(true);
    const failingHandler = vi.fn().mockRejectedValue(new Error('RLS or network failure'));
    (service as any).handlers.set('workout_session', failingHandler);

    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'workout_session',
      payload: {
        workout: { id: 'w-keep-me', client_id: 'c-1', completed: true },
        sets: [{ id: 's-1', exercise_name: 'Press banca', weight_kg: 80, reps_done: 8 }],
      },
      timestamp: Date.now() - 1000,
      attempts: 0,
      nextAttemptAt: 0,
      status: 'pending',
    });

    for (let i = 0; i < 4; i++) {
      await service.processQueue(true);
    }

    expect(failingHandler).toHaveBeenCalledTimes(4);
    expect(stores['sync_queue'].length).toBe(1);
    expect(stores['sync_dead_letter'].length).toBe(0);
    expect(stores['sync_queue'][0].attempts).toBe(4);
    expect(stores['sync_queue'][0].status).toBe('failed');
    expect(stores['sync_queue'][0].nextAttemptAt).toBeGreaterThan(Date.now());
    expect(service.failedWorkoutsCount()).toBe(1);
    expect(service.status()).toBe('error');
  });

  it('should move non-critical telemetry_batch to dead-letter after 3 failures', async () => {
    vi.spyOn(service, 'checkConnectionDynamic').mockResolvedValue(true);
    const failingTelemetry = vi.fn().mockResolvedValue(false);
    (service as any).handlers.set('telemetry_batch', failingTelemetry);

    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'telemetry_batch',
      payload: [{ event_name: 'app_opened' }],
      timestamp: Date.now() - 1000,
      attempts: 0,
      nextAttemptAt: 0,
    });

    for (let i = 0; i < 3; i++) {
      await service.processQueue(true);
    }

    expect(stores['sync_queue'].length).toBe(0);
    expect(stores['sync_dead_letter'].length).toBe(1);
  });

  it('should rescue trapped workout_session items from sync_dead_letter without duplicating', async () => {
    // Un entreno atrapado en dead-letter y otro que ya está en sync_queue
    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'workout_session',
      payload: {
        workout: { id: 'w-existing', client_id: 'c-1', completed: true },
        sets: [],
      },
      timestamp: 1000,
      attempts: 1,
      status: 'failed',
    });

    stores['sync_dead_letter'].push(
      {
        id: nextIds['sync_dead_letter']++,
        type: 'workout_session',
        payload: {
          workout: { id: 'w-trapped', client_id: 'c-1', completed: true },
          sets: [{ id: 's-trapped', exercise_name: 'Peso muerto', weight_kg: 120, reps_done: 5 }],
        },
        timestamp: 500,
        attempts: 3,
        reason: 'max_attempts_exceeded',
      },
      {
        id: nextIds['sync_dead_letter']++,
        type: 'workout_session',
        payload: {
          workout: { id: 'w-existing', client_id: 'c-1', completed: true },
          sets: [],
        },
        timestamp: 900,
        attempts: 3,
      },
      {
        id: nextIds['sync_dead_letter']++,
        type: 'telemetry_batch',
        payload: [{ event_name: 'ignored' }],
        timestamp: 800,
        attempts: 3,
      }
    );

    const recovered = await service.recoverDeadLetterWorkouts();

    expect(recovered).toBe(1);
    expect(stores['sync_queue'].length).toBe(2);
    expect(stores['sync_queue'].some((i) => i.payload.workout.id === 'w-trapped')).toBe(true);
    // Los dos workout_session salieron de dead-letter, pero telemetry_batch quedó intacto
    expect(stores['sync_dead_letter'].length).toBe(1);
    expect(stores['sync_dead_letter'][0].type).toBe('telemetry_batch');
    expect(service.pendingWorkoutsCount()).toBe(2);
  });

  it('should schedule automatic backoff retry and succeed when timer fires', async () => {
    vi.useFakeTimers();
    vi.spyOn(service, 'checkConnectionDynamic').mockResolvedValue(true);

    let call = 0;
    const flakyHandler = vi.fn().mockImplementation(async () => {
      call++;
      if (call === 1) throw new Error('temporary outage');
      return true;
    });
    (service as any).handlers.set('workout_session', flakyHandler);

    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'workout_session',
      payload: {
        workout: { id: 'w-backoff', client_id: 'c-1', completed: true },
        sets: [{ id: 's-b1', exercise_name: 'Remo', weight_kg: 60, reps_done: 10 }],
      },
      timestamp: Date.now() - 1000,
      attempts: 0,
      nextAttemptAt: 0,
    });

    await service.processQueue();
    expect(flakyHandler).toHaveBeenCalledTimes(1);
    expect(stores['sync_queue'].length).toBe(1);
    expect(service.status()).toBe('error');

    // Avanzar 10s (backoff del intento 1 = 2^1 * 5000ms = 10000ms)
    await vi.advanceTimersByTimeAsync(10_500);

    expect(flakyHandler).toHaveBeenCalledTimes(2);
    expect(stores['sync_queue'].length).toBe(0);
    expect(service.failedWorkoutsCount()).toBe(0);
    expect(service.status()).toBe('online');
  });

  it('should retry immediately on manual retryFailed() bypassing cooldown', async () => {
    vi.spyOn(service, 'checkConnectionDynamic').mockResolvedValue(true);
    const handler = vi.fn().mockResolvedValue(true);
    (service as any).handlers.set('workout_session', handler);

    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'workout_session',
      payload: {
        workout: { id: 'w-manual', client_id: 'c-1', completed: true },
        sets: [],
      },
      timestamp: Date.now() - 1000,
      attempts: 2,
      nextAttemptAt: Date.now() + 120_000, // En cooldown de 2 minutos
      status: 'failed',
      lastError: 'timeout',
    });

    await service.retryFailed();

    expect(handler).toHaveBeenCalledTimes(1);
    expect(stores['sync_queue'].length).toBe(0);
    expect(service.status()).toBe('online');
  });

  it('should skip urgent flush for >20 telemetry items, but NEVER skip when a workout_session is queued', async () => {
    for (let i = 0; i < 25; i++) {
      stores['sync_queue'].push({ id: nextIds['sync_queue']++, type: 'telemetry_batch', payload: [] });
    }

    const processSpy = vi.spyOn(service, 'processQueue').mockResolvedValue();

    await service.attemptUrgentFlush();
    expect(processSpy).not.toHaveBeenCalled();

    // Añadir un workout_session: ahora NO debe saltarse el flush urgente
    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'workout_session',
      payload: { workout: { id: 'w-urgent' }, sets: [] },
    });

    await service.attemptUrgentFlush();
    expect(processSpy).toHaveBeenCalledTimes(1);
  });

  it('should upsert workout_logs BEFORE set_logs with onConflict id and award XP via server RPC', async () => {
    vi.spyOn(service, 'checkConnectionDynamic').mockResolvedValue(true);
    const callOrder: string[] = [];

    const mockSupabase = {
      rpc: vi.fn((fn: string, params: any) => {
        callOrder.push(`rpc:${fn}:${params?.p_workout_log_id}`);
        return Promise.resolve({ data: { xpTotal: 11, awardedXp: 11, alreadyAwarded: false }, error: null });
      }),
      from: vi.fn((table: string) => {
        if (table === 'workout_logs') {
          return {
            upsert: vi.fn((_row: any, opts: any) => {
              callOrder.push(`workout_logs:${opts?.onConflict}`);
              return {
                select: () => ({
                  single: () => Promise.resolve({ data: { id: 'w-order-1' }, error: null }),
                }),
              };
            }),
          };
        }
        if (table === 'set_logs') {
          return {
            upsert: vi.fn((_rows: any, opts: any) => {
              callOrder.push(`set_logs:${opts?.onConflict}`);
              return Promise.resolve({ error: null });
            }),
          };
        }
        if (table === 'completed_days') {
          return {
            upsert: vi.fn(() => Promise.resolve({ error: null })),
          };
        }
        if (table === 'profiles') {
          return {
            select: () => ({
              eq: () => ({
                single: () => Promise.resolve({ data: null, error: null }),
              }),
            }),
          };
        }
        return {};
      }),
    };

    (service as any).supabase = mockSupabase;

    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'workout_session',
      payload: {
        workout: {
          id: 'w-order-1',
          client_id: 'c-1',
          assigned_routine_id: 'ar-1',
          routine_id: 'r-1',
          day_id: 'd-1',
          logged_date: '2026-12-26',
          completed: true,
        },
        label: 'Pierna',
        sets: [
          {
            id: 's-order-1',
            exercise_id: 'ex-1',
            exercise_name: 'Sentadilla',
            set_number: 1,
            weight_kg: 100,
            reps_done: 5,
            completed_at: '2026-12-26T10:00:00Z',
          },
        ],
        xp: { daysXp: 10, setsXp: 1, progressXp: 0 },
      },
      timestamp: Date.now() - 1000,
      attempts: 0,
      nextAttemptAt: 0,
    });

    await service.processQueue();

    expect(callOrder).toEqual(['workout_logs:id', 'set_logs:id', 'rpc:award_workout_xp:w-order-1']);
    expect(stores['sync_queue'].length).toBe(0);
  });

  it('should pause processQueue without burning attempts when unauthenticated', async () => {
    vi.spyOn(service, 'hasAuthenticatedSession').mockResolvedValue(false);
    const handler = vi.fn().mockResolvedValue(true);
    (service as any).handlers.set('workout_session', handler);

    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'workout_session',
      payload: { workout: { id: 'w-unauth', client_id: 'c-1', completed: true }, sets: [] },
      timestamp: Date.now() - 1000,
      attempts: 0,
      nextAttemptAt: 0,
    });

    await service.processQueue();

    expect(handler).not.toHaveBeenCalled();
    expect(stores['sync_queue'].length).toBe(1);
    expect(stores['sync_queue'][0].attempts).toBe(0);
  });

  it('should silently drop stale unauthenticated telemetry_batch events missing user_id', async () => {
    vi.spyOn(service, 'checkConnectionDynamic').mockResolvedValue(true);
    const insertMock = vi.fn(() => Promise.resolve({ error: null }));
    (service as any).supabase = {
      from: vi.fn(() => ({ insert: insertMock })),
    };

    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'telemetry_batch',
      payload: [{ event_name: 'app_opened', properties: {} }],
      timestamp: Date.now() - 1000,
      attempts: 0,
      nextAttemptAt: 0,
    });

    await service.processQueue();

    expect(insertMock).not.toHaveBeenCalled();
    expect(stores['sync_queue'].length).toBe(0);
  });

  it('should forward warmup, RPE/RIR, and substitution fields and default legacy payloads safely', async () => {
    vi.spyOn(service, 'checkConnectionDynamic').mockResolvedValue(true);
    let capturedSets: any[] = [];

    (service as any).supabase = {
      rpc: vi.fn(() => Promise.resolve({ data: {}, error: null })),
      from: vi.fn((table: string) => {
        if (table === 'workout_logs') {
          return {
            upsert: vi.fn(() => ({
              select: () => ({
                single: () => Promise.resolve({ data: { id: 'w-real-1' }, error: null }),
              }),
            })),
          };
        }
        if (table === 'set_logs') {
          return {
            upsert: vi.fn((rows: any[]) => {
              capturedSets = rows;
              return Promise.resolve({ error: null });
            }),
          };
        }
        if (table === 'completed_days') {
          return { upsert: vi.fn(() => Promise.resolve({ error: null })) };
        }
        if (table === 'profiles') {
          return {
            select: () => ({
              eq: () => ({
                single: () => Promise.resolve({ data: null, error: null }),
              }),
            }),
          };
        }
        return {};
      }),
    };

    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'workout_session',
      payload: {
        workout: {
          id: 'w-real-1',
          client_id: 'c-1',
          assigned_routine_id: 'ar-1',
          routine_id: 'r-1',
          day_id: 'd-1',
          logged_date: '2026-12-28',
          completed: true,
        },
        label: 'Empuje',
        sets: [
          {
            id: 's-legacy',
            exercise_id: 'ex-1',
            exercise_name: 'Press banca',
            set_number: 1,
            weight_kg: 80,
            reps_done: 8,
            completed_at: '2026-12-28T10:00:00Z',
          },
          {
            id: 's-warmup',
            exercise_id: 'ex-1',
            catalog_exercise_id: 'cat-db-press',
            exercise_name: 'Press mancuernas',
            set_number: 0,
            weight_kg: 20,
            reps_done: 12,
            is_warmup: true,
            actual_rpe: null,
            actual_rir: null,
            substituted_from_catalog_id: 'cat-bench',
            completed_at: '2026-12-28T09:55:00Z',
          },
          {
            id: 's-rpe',
            exercise_id: 'ex-1',
            catalog_exercise_id: 'cat-db-press',
            exercise_name: 'Press mancuernas',
            set_number: 1,
            weight_kg: 32,
            reps_done: 8,
            is_warmup: false,
            actual_rpe: 8.5,
            actual_rir: 1,
            substituted_from_catalog_id: 'cat-bench',
            completed_at: '2026-12-28T10:05:00Z',
          },
        ],
      },
      timestamp: Date.now() - 1000,
      attempts: 0,
      nextAttemptAt: 0,
    });

    await service.processQueue();

    expect(capturedSets.length).toBe(3);
    expect(capturedSets[0]).toMatchObject({
      id: 's-legacy',
      is_warmup: false,
      actual_rpe: null,
      actual_rir: null,
      substituted_from_catalog_id: null,
    });
    expect(capturedSets[1]).toMatchObject({
      id: 's-warmup',
      is_warmup: true,
      actual_rpe: null,
      actual_rir: null,
      substituted_from_catalog_id: 'cat-bench',
    });
    expect(capturedSets[2]).toMatchObject({
      id: 's-rpe',
      is_warmup: false,
      actual_rpe: 8.5,
      actual_rir: 1,
      substituted_from_catalog_id: 'cat-bench',
    });
  });

  it('should preserve all queued workouts across offline periods, mid-sync disconnects, and concurrent enqueues without losing any session', async () => {
    let online = false;
    vi.spyOn(service, 'checkConnectionDynamic').mockImplementation(async () => {
      service.isOnline.set(online);
      return online;
    });

    const syncedWorkoutIds: string[] = [];
    let releaseFirstSync!: () => void;
    const firstSyncBlocked = new Promise<void>((resolve) => {
      releaseFirstSync = resolve;
    });

    let calls = 0;
    (service as any).handlers.set('workout_session', async (payload: any) => {
      calls++;
      if (calls === 1) {
        await firstSyncBlocked;
      }
      if (calls === 2) {
        // Simular caída de red durante el segundo entrenamiento
        online = false;
        throw new Error('Failed to fetch');
      }
      syncedWorkoutIds.push(payload.workout.id);
      return true;
    });

    // 1. Encolar 2 entrenamientos estando offline
    await service.enqueue('workout_session', {
      workout: { id: 'w-offline-1', client_id: 'c-1', completed: true },
      sets: [{ id: 's-off-1', exercise_name: 'Sentadilla', weight_kg: 100, reps_done: 5 }],
    });
    await service.enqueue('workout_session', {
      workout: { id: 'w-offline-2', client_id: 'c-1', completed: true },
      sets: [{ id: 's-off-2', exercise_name: 'Press banca', weight_kg: 80, reps_done: 8 }],
    });

    expect(service.pendingWorkoutsCount()).toBe(2);
    expect(syncedWorkoutIds).toEqual([]);

    // 2. Recuperar conexión e iniciar sincronización del primero
    online = true;
    const firstPass = service.processQueue();

    // 3. Mientras se sincroniza el primero, el atleta guarda un 3.er entreno concurrentemente
    await service.enqueue('workout_session', {
      workout: { id: 'w-concurrent-3', client_id: 'c-1', completed: true },
      sets: [{ id: 's-off-3', exercise_name: 'Peso muerto', weight_kg: 140, reps_done: 3 }],
    });

    releaseFirstSync();
    await firstPass;

    // El primero sincronizó; el segundo falló por caída de red y el tercero sigue intacto en la cola
    expect(syncedWorkoutIds).toEqual(['w-offline-1']);
    expect(stores['sync_dead_letter'].length).toBe(0);
    expect(stores['sync_queue'].map((i) => i.payload.workout.id)).toEqual([
      'w-offline-2',
      'w-concurrent-3',
    ]);

    // 4. Vuelve la conexión y se reintenta: los 2 entrenamientos restantes sincronizan sin pérdida
    online = true;
    await service.retryFailed();

    expect(syncedWorkoutIds).toEqual(['w-offline-1', 'w-offline-2', 'w-concurrent-3']);
    expect(stores['sync_queue'].length).toBe(0);
    expect(stores['sync_dead_letter'].length).toBe(0);
    expect(service.pendingWorkoutsCount()).toBe(0);
    expect(service.failedWorkoutsCount()).toBe(0);
  });

  it('should drop queued cosmetic_equip cleanly without dead-letter or permanent error when sprint17a is not applied (PGRST202)', async () => {
    vi.spyOn(service, 'checkConnectionDynamic').mockResolvedValue(false);

    // Deduplicación: encolar 2 cambios offline deja solo el más reciente
    await service.enqueue('cosmetic_equip', { color: 'color_verde_oliva', texture: '', frame: 'none', banner: '', title: '' });
    await service.enqueue('cosmetic_equip', { color: 'color_cromo', texture: 'texture_malla', frame: 'frame_chapa', banner: '', title: '' });

    expect(stores['sync_queue'].length).toBe(1);
    expect(stores['sync_queue'][0].payload.color).toBe('color_cromo');

    // Al reconectar contra un servidor sin sprint17a, equip_cosmetics devuelve PGRST202
    const rpcSpy = vi.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST202', message: 'Could not find the function public.equip_cosmetics in the schema cache' },
    });
    (service as any).supabase = { rpc: rpcSpy };
    vi.spyOn(service, 'checkConnectionDynamic').mockResolvedValue(true);

    await service.processQueue(true);

    expect(rpcSpy).toHaveBeenCalledTimes(1);
    expect(stores['sync_queue'].length).toBe(0);
    expect(stores['sync_dead_letter'].length).toBe(0);
    expect(service.pendingCount()).toBe(0);
    expect(service.lastSyncError()).toBeNull();
    expect(service.status()).toBe('online');
  });
});
