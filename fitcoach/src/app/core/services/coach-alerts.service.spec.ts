import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CoachAlert, CoachAlertsService, sortCoachAlerts } from './coach-alerts.service';

describe('CoachAlertsService', () => {
  let service: CoachAlertsService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [CoachAlertsService],
    });
    service = TestBed.inject(CoachAlertsService);
  });

  it('should sort high severity before medium and prioritize inactivity > adherence_drop > plateau', () => {
    const unsorted: CoachAlert[] = [
      {
        id: 'plateau:1',
        clientId: 'c1',
        clientName: 'Ana',
        type: 'plateau',
        severity: 'medium',
        title: 'Estancado en Sentadilla',
        detail: '3 sesiones a 80 kg',
        exerciseName: 'Sentadilla',
        metricValue: 3,
      },
      {
        id: 'inactivity:2',
        clientId: 'c2',
        clientName: 'Carlos',
        type: 'inactivity',
        severity: 'high',
        title: 'Lleva 8 días sin entrenar',
        detail: 'Último el 19/12',
        metricValue: 8,
      },
      {
        id: 'adherence_drop:3',
        clientId: 'c3',
        clientName: 'Bea',
        type: 'adherence_drop',
        severity: 'high',
        title: 'Caída de adherencia semanal',
        detail: 'De 4 a 1 sesiones',
        metricValue: 75,
      },
    ];

    const sorted = sortCoachAlerts(unsorted);
    expect(sorted.map((a) => a.id)).toEqual(['inactivity:2', 'adherence_drop:3', 'plateau:1']);
  });

  it('should load alerts via get_coach_actionable_alerts RPC and expose highPriorityCount', async () => {
    const rpcSpy = vi.fn().mockResolvedValue({
      data: [
        {
          id: 'inactivity:c1',
          clientId: 'c1',
          clientName: 'Elena',
          type: 'inactivity',
          severity: 'high',
          title: 'Lleva 7 días sin entrenar',
          detail: 'Último el 20/12',
          metricValue: 7,
        },
        {
          id: 'plateau:c2:bench',
          clientId: 'c2',
          clientName: 'Luis',
          type: 'plateau',
          severity: 'medium',
          title: 'Estancado en Press de banca',
          detail: '3 sesiones sin superar 80 kg',
          exerciseName: 'Press de banca',
          metricValue: 3,
        },
      ],
      error: null,
    });
    (service as any).sb = { rpc: rpcSpy };

    const result = await service.loadAlerts();

    expect(rpcSpy).toHaveBeenCalledWith('get_coach_actionable_alerts');
    expect(result.length).toBe(2);
    expect(service.highPriorityCount()).toBe(1);
    expect(service.loading()).toBe(false);
  });

  it('should dismiss and restore alerts during the session', async () => {
    (service as any).sb = {
      rpc: vi.fn().mockResolvedValue({
        data: [
          {
            id: 'inactivity:c1',
            clientId: 'c1',
            clientName: 'Elena',
            type: 'inactivity',
            severity: 'high',
            title: 'Lleva 7 días sin entrenar',
            detail: 'Último el 20/12',
            metricValue: 7,
          },
        ],
        error: null,
      }),
    };

    await service.loadAlerts();
    expect(service.alerts().length).toBe(1);

    service.dismiss('inactivity:c1');
    expect(service.alerts().length).toBe(0);
    expect(service.hasDismissedAlerts()).toBe(true);

    service.restoreDismissed();
    expect(service.alerts().length).toBe(1);
    expect(service.hasDismissedAlerts()).toBe(false);
  });
});

