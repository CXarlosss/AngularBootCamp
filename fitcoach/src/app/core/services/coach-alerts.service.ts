import { Injectable, signal, computed } from '@angular/core';
import { supabase } from '../supabase.client';

export type CoachAlertType = 'inactivity' | 'plateau' | 'adherence_drop';
export type CoachAlertSeverity = 'high' | 'medium';

export interface CoachAlert {
  id: string;
  clientId: string;
  clientName: string;
  type: CoachAlertType;
  severity: CoachAlertSeverity;
  title: string;
  detail: string;
  exerciseName?: string | null;
  metricValue: number;
}

const SEVERITY_ORDER: Record<CoachAlertSeverity, number> = { high: 0, medium: 1 };
const TYPE_ORDER: Record<CoachAlertType, number> = {
  inactivity: 0,
  adherence_drop: 1,
  plateau: 2,
};

export function sortCoachAlerts(alerts: CoachAlert[]): CoachAlert[] {
  return [...alerts].sort(
    (a, b) =>
      (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9) ||
      (TYPE_ORDER[a.type] ?? 9) - (TYPE_ORDER[b.type] ?? 9) ||
      (b.metricValue ?? 0) - (a.metricValue ?? 0) ||
      a.clientName.localeCompare(b.clientName, 'es')
  );
}

@Injectable({ providedIn: 'root' })
export class CoachAlertsService {
  private sb = supabase;
  private readonly DISMISSED_STORAGE_KEY = 'fc_dismissed_coach_alerts';

  readonly rawAlerts = signal<CoachAlert[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private readonly dismissedIds = signal<Set<string>>(this.readDismissedFromSession());

  readonly alerts = computed(() => {
    const dismissed = this.dismissedIds();
    return this.rawAlerts().filter((a) => !dismissed.has(a.id));
  });

  readonly highPriorityCount = computed(
    () => this.alerts().filter((a) => a.severity === 'high').length
  );

  async loadAlerts(): Promise<CoachAlert[]> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const { data, error } = await this.sb.rpc('get_coach_actionable_alerts');

      if (error) {
        console.error('[CoachAlertsService] Error cargando alertas:', error.message);
        this.error.set(error.message);
        return this.alerts();
      }

      const parsed = Array.isArray(data) ? (data as CoachAlert[]) : [];
      const sorted = sortCoachAlerts(parsed);
      this.rawAlerts.set(sorted);
      return this.alerts();
    } catch (e: any) {
      console.error('[CoachAlertsService] Error inesperado cargando alertas:', e);
      this.error.set(e?.message || 'Error al cargar alertas');
      return this.alerts();
    } finally {
      this.loading.set(false);
    }
  }

  dismiss(alertId: string): void {
    const next = new Set(this.dismissedIds());
    next.add(alertId);
    this.dismissedIds.set(next);
    this.persistDismissedToSession(next);
  }

  restoreDismissed(): void {
    const empty = new Set<string>();
    this.dismissedIds.set(empty);
    this.persistDismissedToSession(empty);
  }

  hasDismissedAlerts = computed(() => {
    const dismissed = this.dismissedIds();
    return this.rawAlerts().some((a) => dismissed.has(a.id));
  });

  private readDismissedFromSession(): Set<string> {
    try {
      const raw = typeof sessionStorage !== 'undefined'
        ? sessionStorage.getItem(this.DISMISSED_STORAGE_KEY)
        : null;
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  private persistDismissedToSession(ids: Set<string>): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(this.DISMISSED_STORAGE_KEY, JSON.stringify([...ids]));
      }
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
  }
}

