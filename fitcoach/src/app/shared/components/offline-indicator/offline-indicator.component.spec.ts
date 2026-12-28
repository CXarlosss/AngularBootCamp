import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { OfflineIndicatorComponent } from './offline-indicator.component';
import { SyncQueueService } from '../../../core/services/sync-queue.service';
import { OfflineStorageService } from '../../../core/services/offline-storage.service';

describe('OfflineIndicatorComponent + SyncQueueService (failed & dead-letter visibility/retry)', () => {
  let stores: Record<string, any[]>;
  let nextIds: Record<string, number>;
  let syncQueue: SyncQueueService;

  beforeEach(async () => {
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

    const mockStorage = {
      addItem: vi.fn((storeName: string, item: any) => {
        const list = stores[storeName] ?? (stores[storeName] = []);
        const id = nextIds[storeName]++;
        list.push({ ...item, id });
        return Promise.resolve(id);
      }),
      getAll: vi.fn((storeName: string) =>
        Promise.resolve((stores[storeName] ?? []).map((x) => ({ ...x })))
      ),
      deleteItem: vi.fn((storeName: string, id: any) => {
        stores[storeName] = (stores[storeName] ?? []).filter((item) => item.id !== id);
        return Promise.resolve();
      }),
      updateItem: vi.fn((storeName: string, item: any) => {
        const list = stores[storeName] ?? [];
        const idx = list.findIndex((x) => x.id === item.id);
        if (idx >= 0) list[idx] = { ...item };
        else list.push({ ...item });
        return Promise.resolve(item.id);
      }),
    };

    await TestBed.configureTestingModule({
      imports: [OfflineIndicatorComponent],
      providers: [
        SyncQueueService,
        { provide: OfflineStorageService, useValue: mockStorage },
      ],
    }).compileComponents();

    syncQueue = TestBed.inject(SyncQueueService);
    vi.spyOn(syncQueue, 'hasAuthenticatedSession').mockResolvedValue(true);
    vi.spyOn(syncQueue, 'checkConnectionDynamic').mockResolvedValue(true);
  });

  afterEach(() => {
    syncQueue.ngOnDestroy();
  });

  it('keeps a workout visible in the app with a working Reintentar button after 3 consecutive failures', async () => {
    const fixture = TestBed.createComponent(OfflineIndicatorComponent);

    let shouldFail = true;
    const syncedIds: string[] = [];
    (syncQueue as any).handlers.set('workout_session', async (payload: any) => {
      if (shouldFail) {
        throw new Error('Supabase timeout');
      }
      syncedIds.push(payload.workout.id);
      return true;
    });

    stores['sync_queue'].push({
      id: nextIds['sync_queue']++,
      type: 'workout_session',
      payload: {
        workout: { id: 'w-fail-3x', client_id: 'c-1', completed: true },
        sets: [{ id: 's-1', exercise_name: 'Sentadilla', weight_kg: 100, reps_done: 5 }],
      },
      timestamp: Date.now() - 1000,
      attempts: 0,
      nextAttemptAt: 0,
      status: 'pending',
    });

    // Fallar 3 veces seguidas
    for (let i = 0; i < 3; i++) {
      await syncQueue.processQueue(true);
    }

    // No se pierde ni pasa a sync_dead_letter
    expect(stores['sync_queue']).toHaveLength(1);
    expect(stores['sync_queue'][0].attempts).toBe(3);
    expect(stores['sync_dead_letter']).toHaveLength(0);

    // Es visible en la app con alerta y botón Reintentar
    fixture.detectChanges();
    const alertBanner = fixture.nativeElement.querySelector('.error-banner[role="alert"]') as HTMLElement | null;
    expect(alertBanner).not.toBeNull();
    expect(alertBanner!.textContent).toContain('No se pudo sincronizar 1');
    expect(alertBanner!.textContent).toContain('a salvo en este dispositivo');

    const retryBtn = alertBanner!.querySelector('button.retry-btn') as HTMLButtonElement | null;
    expect(retryBtn).not.toBeNull();
    expect(retryBtn!.textContent?.trim()).toBe('Reintentar');

    // Al pulsar Reintentar cuando el backend responde, se sincroniza y desaparece la alerta
    shouldFail = false;
    retryBtn!.click();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 20));
    fixture.detectChanges();

    expect(syncedIds).toEqual(['w-fail-3x']);
    expect(stores['sync_queue']).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('.error-banner')).toBeNull();
  });

  it('surfaces workouts already trapped in sync_dead_letter in the app UI and syncs them when clicking Reintentar', async () => {
    // Simular un entreno ya atrapado en sync_dead_letter de una versión anterior de la PWA
    stores['sync_dead_letter'].push({
      id: nextIds['sync_dead_letter']++,
      type: 'workout_session',
      payload: {
        workout: { id: 'w-legacy-dead-letter', client_id: 'c-1', completed: true },
        sets: [{ id: 's-dl-1', exercise_name: 'Peso muerto', weight_kg: 130, reps_done: 5 }],
      },
      timestamp: Date.now() - 60_000,
      attempts: 3,
      reason: 'max_attempts_exceeded',
    });

    const syncedIds: string[] = [];
    (syncQueue as any).handlers.set('workout_session', async (payload: any) => {
      syncedIds.push(payload.workout.id);
      return true;
    });

    // Refrescar estado inicial antes de cualquier rescate manual
    await (syncQueue as any).updatePendingCount();

    const fixture = TestBed.createComponent(OfflineIndicatorComponent);
    fixture.detectChanges();

    // Debe verse en la app (nunca quedar oculto) con el botón Reintentar
    const alertBanner = fixture.nativeElement.querySelector('.error-banner[role="alert"]') as HTMLElement | null;
    expect(alertBanner).not.toBeNull();
    expect(alertBanner!.textContent).toContain('No se pudo sincronizar 1');

    const retryBtn = alertBanner!.querySelector('button.retry-btn') as HTMLButtonElement | null;
    expect(retryBtn).not.toBeNull();

    // Al pulsar Reintentar se rescata de sync_dead_letter, sincroniza y limpia ambas colas
    retryBtn!.click();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 20));
    fixture.detectChanges();

    expect(syncedIds).toEqual(['w-legacy-dead-letter']);
    expect(stores['sync_dead_letter']).toHaveLength(0);
    expect(stores['sync_queue']).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('.error-banner')).toBeNull();
  });
});
