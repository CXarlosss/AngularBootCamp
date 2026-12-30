import { Injectable, signal, computed, inject, OnDestroy } from '@angular/core';
import { OfflineStorageService } from './offline-storage.service';
import { supabase } from '../supabase.client';
import { WorkoutXpAwardResult } from '../progression/progression.models';

export type SyncQueueItemType = 'workout_session' | 'telemetry_batch' | 'cosmetic_equip' | 'data';

export interface SyncQueueItem {
  id?: number;
  type: SyncQueueItemType;
  payload: any;
  timestamp: number;
  attempts: number;
  nextAttemptAt?: number;
  lastError?: string;
  lastAttemptAt?: number;
  status?: 'pending' | 'failed';
}

export type SyncStatus = 'offline' | 'syncing' | 'error' | 'pending' | 'online';

@Injectable({ providedIn: 'root' })
export class SyncQueueService implements OnDestroy {
  private storage = inject(OfflineStorageService);
  private supabase = supabase;

  private readonly NON_CRITICAL_MAX_ATTEMPTS = 3;
  private readonly MAX_BACKOFF_MS = 5 * 60 * 1000; // 5 minutos máximo entre reintentos automáticos

  public isSyncing = signal(false);
  public isOnline = signal(typeof navigator !== 'undefined' ? navigator.onLine : true);
  public pendingCount = signal(0);
  public pendingWorkoutsCount = signal(0);
  public failedWorkoutsCount = signal(0);
  public lastSyncError = signal<string | null>(null);
  public recoveredWorkoutsCount = signal(0);
  public lastWorkoutXpAward = signal<WorkoutXpAwardResult | null>(null);

  private currentSyncId: string | null = null;
  private pendingRescan = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private authSub: { unsubscribe: () => void } | null = null;
  private handlers = new Map<string, (payload: any) => Promise<boolean>>();

  private readonly onOnlineHandler = () => {
    this.isOnline.set(true);
    this.processQueue();
  };

  private readonly onOfflineHandler = () => {
    this.isOnline.set(false);
    this.clearRetryTimer();
  };

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.onOnlineHandler);
      window.addEventListener('offline', this.onOfflineHandler);
    }

    // Al iniciar sesión o renovar token, vaciar automáticamente la cola pendiente
    try {
      const { data } = this.supabase.auth.onAuthStateChange((event, session) => {
        if (session && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
          void this.flushPending();
        }
      });
      this.authSub = data?.subscription ?? null;
    } catch {
      // Ignorar en entornos de test sin auth mockeado
    }

    this.registerDefaultHandlers();
    void this.updatePendingCount();
  }

  ngOnDestroy(): void {
    this.clearRetryTimer();
    this.authSub?.unsubscribe();
    this.authSub = null;
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.onOnlineHandler);
      window.removeEventListener('offline', this.onOfflineHandler);
    }
  }

  private isCriticalItem(item: Pick<SyncQueueItem, 'type'>): boolean {
    return item.type === 'workout_session';
  }

  private ensureWorkoutPayloadIds(payload: any): boolean {
    let mutated = false;
    if (payload?.workout && !payload.workout.id) {
      payload.workout.id = crypto.randomUUID();
      mutated = true;
    }
    if (Array.isArray(payload?.sets)) {
      for (const s of payload.sets) {
        if (s && !s.id) {
          s.id = crypto.randomUUID();
          mutated = true;
        }
      }
    }
    return mutated;
  }

  private registerDefaultHandlers() {
    this.handlers.set('telemetry_batch', async (payload: any[]) => {
      const validEvents = (Array.isArray(payload) ? payload : []).filter((e: any) =>
        Boolean(e?.user_id)
      );
      if (validEvents.length === 0) {
        // Descartar silenciosamente eventos antiguos sin user_id (de PWAs previas al fix de /auth/login)
        return true;
      }

      console.log('[SyncQueue] Processing telemetry_batch handler:', validEvents.length, 'events');
      const { error } = await this.supabase.from('analytics_events').insert(validEvents);
      if (error) {
        console.error('[SyncQueue] Error inserting telemetry_batch:', error);
        return false;
      }
      return true;
    });

    this.handlers.set('cosmetic_equip', async (payload: {
      color?: string | null;
      texture?: string | null;
      frame?: string | null;
      banner?: string | null;
      title?: string | null;
    }) => {
      const { error } = await this.supabase.rpc('equip_cosmetics', {
        p_color: payload.color ?? null,
        p_texture: payload.texture ?? '',
        p_frame: payload.frame ?? 'none',
        p_banner: payload.banner ?? '',
        p_title: payload.title ?? '',
      });
      if (error) {
        const code = String((error as any).code ?? '');
        const msg = String(error.message ?? '').toLowerCase();
        const isMissingRpc =
          code === '42883' ||
          code === 'PGRST202' ||
          msg.includes('could not find the function') ||
          msg.includes('does not exist');
        if (isMissingRpc) {
          // Sin sprint17a aplicada en servidor: descartar limpiamente sin reintentos ni dead-letter
          console.warn(
            '[SyncQueue] equip_cosmetics no existe en servidor (sprint17a pendiente); descartando cosmetic_equip sin error permanente.'
          );
          return true;
        }
        console.error('[SyncQueue] Error syncing cosmetic_equip:', error);
        return false;
      }
      return true;
    });

    this.handlers.set('workout_session', async (payload) => {
      console.log('[SyncQueue] Processing workout_session handler:', payload);

      // 1. Subir workout_log primero con upsert idempotente por id (incluye snapshots congelados)
      const { data: workout, error: workoutError } = await this.supabase
        .from('workout_logs')
        .upsert(
          {
            id: payload.workout.id,
            client_id: payload.workout.client_id,
            assigned_routine_id: payload.workout.assigned_routine_id,
            day_id: payload.workout.day_id,
            logged_date: payload.workout.logged_date,
            completed: payload.workout.completed,
            routine_name_snapshot: payload.workout.routine_name_snapshot ?? null,
            day_label_snapshot: payload.workout.day_label_snapshot ?? payload.label ?? null,
            day_number_snapshot: payload.workout.day_number_snapshot ?? null,
          },
          { onConflict: 'id' }
        )
        .select()
        .single();

      if (workoutError) {
        console.error('[SyncQueue] Error upserting workout_log:', workoutError);
        throw workoutError;
      }

      // 2. Subir set_logs referenciando el workout_log ya confirmado (upsert idempotente por id)
      const setsWithWorkoutId = (payload.sets ?? []).map((s: any) => ({
        id: s.id,
        workout_log_id: workout.id,
        exercise_id: s.exercise_id,
        catalog_exercise_id: s.catalog_exercise_id ?? null,
        exercise_name: s.exercise_name,
        set_number: s.set_number,
        weight_kg: s.weight_kg,
        reps_done: s.reps_done,
        is_warmup: Boolean(s.is_warmup),
        actual_rpe: s.actual_rpe ?? null,
        actual_rir: s.actual_rir ?? null,
        substituted_from_catalog_id: s.substituted_from_catalog_id ?? null,
        prescribed_sets: s.prescribed_sets ?? null,
        prescribed_reps: s.prescribed_reps ?? null,
        prescribed_weight_kg: s.prescribed_weight_kg ?? null,
        completed_at: s.completed_at,
        notes: s.notes
      }));

      if (setsWithWorkoutId.length > 0) {
        const { error: setsError } = await this.supabase
          .from('set_logs')
          .upsert(setsWithWorkoutId, { onConflict: 'id' });

        if (setsError) {
          console.error('[SyncQueue] Error al sincronizar set_logs:', setsError);
          throw setsError;
        }
      }

      // 3. Marcar el día como completado en completed_days
      const { error: compError } = await this.supabase
        .from('completed_days')
        .upsert(
          {
            client_id: payload.workout.client_id,
            routine_id: payload.workout.routine_id,
            day_id: payload.workout.day_id,
            completed_at: new Date().toISOString()
          },
          {
            onConflict: 'client_id,day_id',
            ignoreDuplicates: true
          }
        );

      if (compError) {
        console.error('[SyncQueue] Error marking day as completed:', compError);
      }

      // 4. Notificación para el coach si tiene coach asignado
      try {
        const { data: clientProfile } = await this.supabase
          .from('profiles')
          .select('full_name, coach_id')
          .eq('id', payload.workout.client_id)
          .single();

        if (clientProfile?.coach_id) {
          await this.supabase
            .from('notifications')
            .insert({
              user_id: clientProfile.coach_id,
              type: 'workout_completed',
              title: `💪 ${clientProfile.full_name ?? 'Tu cliente'} ha entrenado`,
              body: `Ha completado: ${payload.label}`,
              data: {
                client_id: payload.workout.client_id,
                routine_id: payload.workout.routine_id,
                day_id: payload.workout.day_id
              },
              created_at: new Date().toISOString()
            });
        }
      } catch (e) {
        console.error('[SyncQueue] Error sending notification to coach:', e);
      }

      // 5. Calcular y otorgar XP en servidor (idempotente por workout_log_id y con límites anti-abuso)
      try {
        const { data: xpData, error: xpError } = await this.supabase.rpc('award_workout_xp', {
          p_workout_log_id: workout.id
        });
        if (xpError) {
          console.error('[SyncQueue] Error awarding server-side XP:', xpError);
        } else if (xpData && typeof xpData === 'object') {
          this.lastWorkoutXpAward.set({
            ...(xpData as WorkoutXpAwardResult),
            workoutLogId: workout.id,
          });
        }
      } catch (e) {
        console.error('[SyncQueue] Unexpected error awarding server-side XP:', e);
      }

      console.log('[SyncQueue] workout_session synced successfully!');
      return true;
    });
  }

  /**
   * Rescata entrenamientos que hayan quedado atrapados en sync_dead_letter
   * (versiones anteriores de la PWA) y los devuelve a sync_queue sin borrar IndexedDB.
   */
  async recoverDeadLetterWorkouts(): Promise<number> {
    let deadItems: any[] = [];
    try {
      deadItems = await this.storage.getAll('sync_dead_letter');
    } catch (e) {
      console.warn('[SyncQueue] No se pudo leer sync_dead_letter:', e);
      return 0;
    }

    const trappedWorkouts = deadItems.filter(
      (item) =>
        item?.type === 'workout_session' ||
        (item?.payload?.workout && Array.isArray(item?.payload?.sets))
    );

    if (trappedWorkouts.length === 0) {
      return 0;
    }

    const currentQueue = await this.storage.getAll('sync_queue');
    const existingWorkoutIds = new Set(
      currentQueue
        .filter((i) => i.type === 'workout_session' && i.payload?.workout?.id)
        .map((i) => i.payload.workout.id)
    );

    let recovered = 0;

    for (const dead of trappedWorkouts) {
      try {
        const payload = dead.payload;
        this.ensureWorkoutPayloadIds(payload);
        const workoutId = payload?.workout?.id;

        if (!workoutId || !existingWorkoutIds.has(workoutId)) {
          await this.storage.addItem('sync_queue', {
            type: 'workout_session',
            payload,
            timestamp: dead.timestamp || Date.now(),
            attempts: 0,
            nextAttemptAt: 0,
            status: 'pending'
          });
          if (workoutId) {
            existingWorkoutIds.add(workoutId);
          }
          recovered++;
        }

        // Solo borrar de sync_dead_letter una vez confirmado en sync_queue
        if (dead.id !== undefined) {
          await this.storage.deleteItem('sync_dead_letter', dead.id);
        }
      } catch (e) {
        console.error('[SyncQueue] Error rescatando entrenamiento de sync_dead_letter:', e);
      }
    }

    if (recovered > 0) {
      console.log(`[SyncQueue] Rescatados ${recovered} entrenamiento(s) desde sync_dead_letter.`);
      this.recoveredWorkoutsCount.update((c) => c + recovered);
      await this.updatePendingCount();
    }

    return recovered;
  }

  async hasAuthenticatedSession(): Promise<boolean> {
    try {
      const { data } = await this.supabase.auth.getSession();
      return !!data?.session;
    } catch {
      return false;
    }
  }

  async checkConnectionDynamic(): Promise<boolean> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.isOnline.set(false);
      return false;
    }

    // No consultar athlete_ranks sin sesión autenticada (evita 401 innecesarios en /auth/login)
    const authed = await this.hasAuthenticatedSession();
    if (!authed) {
      this.isOnline.set(true);
      return true;
    }

    try {
      const { error } = await this.supabase
        .from('athlete_ranks')
        .select('client_id')
        .limit(1);

      if (error && this.isNetworkError(error)) {
        console.warn('[SyncQueue] Dynamic network ping returned network error:', error.message);
        this.isOnline.set(false);
        return false;
      }

      this.isOnline.set(true);
      return true;
    } catch (e) {
      console.warn('[SyncQueue] Dynamic network ping failed (physically offline):', e);
      this.isOnline.set(false);
      return false;
    }
  }

  private isNetworkError(error: any): boolean {
    const msg = String(error?.message ?? error ?? '').toLowerCase();
    return (
      msg.includes('failed to fetch') ||
      msg.includes('networkerror') ||
      msg.includes('network request failed') ||
      msg.includes('load failed') ||
      msg.includes('err_internet_disconnected')
    );
  }

  async enqueue(type: SyncQueueItemType, payload: any) {
    if (type === 'workout_session') {
      this.ensureWorkoutPayloadIds(payload);
    }

    // Deduplicar cosmetic_equip: solo importa la última combinación equipada
    if (type === 'cosmetic_equip') {
      const existing: SyncQueueItem[] = await this.storage.getAll('sync_queue');
      const prev = existing.find((i) => i.type === 'cosmetic_equip');
      if (prev && prev.id !== undefined) {
        await this.storage.updateItem('sync_queue', {
          ...prev,
          payload,
          timestamp: Date.now(),
          attempts: 0,
          nextAttemptAt: 0,
          status: 'pending',
        });
        await this.updatePendingCount();
        const online = await this.checkConnectionDynamic();
        if (online) {
          void this.processQueue();
        }
        return;
      }
    }

    await this.storage.addItem('sync_queue', {
      type,
      payload,
      timestamp: Date.now(),
      attempts: 0,
      nextAttemptAt: 0,
      status: 'pending'
    });
    await this.updatePendingCount();

    const online = await this.checkConnectionDynamic();
    if (online) {
      void this.processQueue();
    }
  }

  async flushPending(): Promise<void> {
    await this.recoverDeadLetterWorkouts();

    const pending = await this.storage.getAll('sync_queue');
    if (pending.length === 0) {
      await this.updatePendingCount();
      return;
    }

    console.log(`[SyncQueue] Recuperando ${pending.length} items de sesión anterior`);
    await this.processQueue();
  }

  async attemptUrgentFlush(): Promise<void> {
    const pending = await this.storage.getAll('sync_queue');
    const hasWorkouts = pending.some((item) => this.isCriticalItem(item));

    if (!hasWorkouts && pending.length > 20) {
      console.log('[SyncQueue] Cola grande sin entrenamientos, skip flush urgente');
      return;
    }
    await this.processQueue();
  }

  /**
   * Reintento manual iniciado por el atleta desde la UI:
   * rescata dead-letter, limpia el cooldown de todos los ítems pendientes y procesa ya.
   */
  async retryFailed(): Promise<void> {
    this.clearRetryTimer();
    await this.recoverDeadLetterWorkouts();

    const items: SyncQueueItem[] = await this.storage.getAll('sync_queue');
    for (const item of items) {
      if ((item.nextAttemptAt && item.nextAttemptAt > 0) || item.status === 'failed') {
        item.nextAttemptAt = 0;
        await this.storage.updateItem('sync_queue', item);
      }
    }

    await this.updatePendingCount();
    await this.processQueue(true);
  }

  async processQueue(forceImmediate = false): Promise<void> {
    if (this.isSyncing()) {
      this.pendingRescan = true;
      return;
    }

    // Si no hay sesión autenticada aún, pausar sin gastar intentos ni disparar 401
    const authed = await this.hasAuthenticatedSession();
    if (!authed) return;

    const online = await this.checkConnectionDynamic();
    if (!online) return;

    this.clearRetryTimer();

    const syncId = `sync_${Date.now()}_${Math.random()}`;
    this.currentSyncId = syncId;
    this.isSyncing.set(true);

    let earliestNextAttemptAt: number | null = null;
    const trackNextAttempt = (ts: number) => {
      if (earliestNextAttemptAt === null || ts < earliestNextAttemptAt) {
        earliestNextAttemptAt = ts;
      }
    };

    try {
      const items: SyncQueueItem[] = await this.storage.getAll('sync_queue');
      if (items.length === 0) {
        return;
      }

      // Priorizar entrenamientos (workout_session) por delante de telemetría; FIFO dentro de cada grupo
      items.sort((a, b) => {
        const aCrit = this.isCriticalItem(a) ? 0 : 1;
        const bCrit = this.isCriticalItem(b) ? 0 : 1;
        if (aCrit !== bCrit) return aCrit - bCrit;
        return (a.timestamp || 0) - (b.timestamp || 0);
      });

      const now = Date.now();

      for (const item of items) {
        if (this.currentSyncId !== syncId) {
          console.warn('[SyncQueue] Sync preempted by newer instance');
          return;
        }

        // Respetar backoff exponencial salvo en reintento manual (forceImmediate)
        if (!forceImmediate && item.nextAttemptAt && item.nextAttemptAt > now) {
          trackNextAttempt(item.nextAttemptAt);
          console.log(
            `[SyncQueue] Skipping item ${item.id} (in cooldown for another ${Math.round((item.nextAttemptAt - now) / 1000)}s)`
          );
          continue;
        }

        const stillOnline = await this.checkConnectionDynamic();
        if (!stillOnline) {
          console.log('[SyncQueue] Connection lost during sync loop, pausing queue processing');
          return;
        }

        const handler = this.handlers.get(item.type);
        if (!handler) continue;

        // Asegurar UUIDs persistidos antes de enviar para que cualquier reintento sea 100% idempotente
        if (this.isCriticalItem(item) && this.ensureWorkoutPayloadIds(item.payload)) {
          await this.storage.updateItem('sync_queue', item);
        }

        const handleFailure = async (reason: string) => {
          item.attempts = (item.attempts || 0) + 1;
          item.lastError = reason;
          item.lastAttemptAt = Date.now();

          if (this.isCriticalItem(item)) {
            // NUNCA descartar ni ocultar un entrenamiento: backoff exponencial con tope y reintento programado
            const backoffDelay = Math.min(Math.pow(2, item.attempts) * 5000, this.MAX_BACKOFF_MS);
            item.nextAttemptAt = Date.now() + backoffDelay;
            item.status = 'failed';
            await this.storage.updateItem('sync_queue', item);
            trackNextAttempt(item.nextAttemptAt);
            this.lastSyncError.set(reason);
            console.warn(
              `[SyncQueue] Workout item ${item.id} failed (attempt ${item.attempts}). Kept safely in queue; retrying in ${Math.round(backoffDelay / 1000)}s. Reason: ${reason}`
            );
          } else if (item.attempts >= this.NON_CRITICAL_MAX_ATTEMPTS) {
            console.error(
              `[SyncQueue] Non-critical item ${item.id} (${item.type}) exceeded max attempts (${this.NON_CRITICAL_MAX_ATTEMPTS}). Moving to Dead-Letter store.`
            );
            await this.moveToDeadLetter({ ...item, failureReason: reason });
            await this.storage.deleteItem('sync_queue', item.id);
          } else {
            const backoffDelay = Math.min(Math.pow(2, item.attempts) * 5000, this.MAX_BACKOFF_MS);
            item.nextAttemptAt = Date.now() + backoffDelay;
            item.status = 'failed';
            await this.storage.updateItem('sync_queue', item);
            trackNextAttempt(item.nextAttemptAt);
            console.warn(
              `[SyncQueue] Item ${item.id} failed. Attempt ${item.attempts}/${this.NON_CRITICAL_MAX_ATTEMPTS}. Retrying in ${Math.round(backoffDelay / 1000)}s. Reason: ${reason}`
            );
          }

          await this.updatePendingCount();
        };

        try {
          const success = await handler(item.payload);
          if (success) {
            console.log(`[SyncQueue] Item ${item.id} synchronized successfully to Supabase.`);
            await this.storage.deleteItem('sync_queue', item.id);
            await this.updatePendingCount();
          } else {
            await handleFailure('Handler returned false (database constraint or rollback)');
          }
        } catch (e: any) {
          await handleFailure(e?.message || 'Unexpected network/runtime error during handler execution');
        }
      }
    } finally {
      if (this.currentSyncId === syncId) {
        this.isSyncing.set(false);
        this.currentSyncId = null;
      }

      await this.updatePendingCount();

      if (this.pendingRescan && this.isOnline()) {
        this.pendingRescan = false;
        void this.processQueue();
        return;
      }
      this.pendingRescan = false;

      if (earliestNextAttemptAt !== null && this.isOnline()) {
        this.scheduleNextRetry(earliestNextAttemptAt);
      }
    }
  }

  private scheduleNextRetry(targetTimestamp: number): void {
    this.clearRetryTimer();
    const delayMs = Math.max(1000, targetTimestamp - Date.now());
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (this.isOnline()) {
        void this.processQueue();
      }
    }, delayMs);
  }

  private clearRetryTimer(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private async moveToDeadLetter(item: any): Promise<void> {
    await this.storage.addItem('sync_dead_letter', {
      ...item,
      failedAt: Date.now(),
      reason: item.failureReason || 'max_attempts_exceeded'
    });
  }

  private async updatePendingCount(): Promise<void> {
    try {
      const items: SyncQueueItem[] = await this.storage.getAll('sync_queue');
      let trappedDeadWorkouts: any[] = [];
      try {
        const deadItems: any[] = await this.storage.getAll('sync_dead_letter');
        trappedDeadWorkouts = (deadItems ?? []).filter(
          (item) =>
            item?.type === 'workout_session' ||
            (item?.payload?.workout && Array.isArray(item?.payload?.sets))
        );
      } catch {
        // Ignorar si un entorno de test no provee sync_dead_letter
      }

      this.pendingCount.set(items.length + trappedDeadWorkouts.length);

      const workouts = items.filter((i) => this.isCriticalItem(i));
      this.pendingWorkoutsCount.set(workouts.length + trappedDeadWorkouts.length);

      const failedWorkouts = workouts.filter((i) => i.status === 'failed' || (i.attempts || 0) > 0);
      this.failedWorkoutsCount.set(failedWorkouts.length + trappedDeadWorkouts.length);

      if (failedWorkouts.length === 0 && trappedDeadWorkouts.length === 0) {
        this.lastSyncError.set(null);
      } else {
        const latestErr =
          failedWorkouts[failedWorkouts.length - 1]?.lastError ??
          trappedDeadWorkouts[trappedDeadWorkouts.length - 1]?.reason ??
          null;
        if (latestErr) {
          this.lastSyncError.set(latestErr);
        }
      }
    } catch (e) {
      console.warn('[SyncQueue] Error updating pending count:', e);
    }
  }

  public readonly status = computed<SyncStatus>(() => {
    if (!this.isOnline()) return 'offline';
    if (this.isSyncing()) return 'syncing';
    if (this.failedWorkoutsCount() > 0) return 'error';
    if (this.pendingWorkoutsCount() > 0) return 'pending';
    return 'online';
  });
}
