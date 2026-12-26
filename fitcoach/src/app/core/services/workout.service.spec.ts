import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WorkoutService } from './workout.service';
import { AuthService } from '../auth/auth.service';
import { NotificationService } from './notification.service';
import { WorkoutLog } from '../models/workout-log.model';

describe('WorkoutService.saveWorkoutLog', () => {
  let service: WorkoutService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        WorkoutService,
        { provide: AuthService, useValue: { user: () => ({ id: 'c-1' }) } },
        { provide: NotificationService, useValue: { create: vi.fn() } },
      ],
    });
    service = TestBed.inject(WorkoutService);
  });

  it('should upsert workout_logs before set_logs using onConflict id', async () => {
    const calls: Array<{ table: string; onConflict?: string; payload: any }> = [];
    const mockSb = {
      from: vi.fn((table: string) => ({
        upsert: vi.fn((payload: any, opts?: any) => {
          calls.push({ table, onConflict: opts?.onConflict, payload });
          return Promise.resolve({ error: null });
        }),
      })),
    };
    (service as any).sb = mockSb;

    const log: WorkoutLog = {
      id: 'w-123',
      clientId: 'c-1',
      assignedRoutineId: 'ar-1',
      dayId: 'd-1',
      loggedDate: new Date('2026-12-26T10:00:00Z'),
      completed: true,
      sets: [
        {
          id: 's-123',
          exerciseId: 'ex-1',
          exerciseName: 'Press banca',
          setNumber: 1,
          weightKg: 80,
          repsDone: 8,
          completedAt: new Date('2026-12-26T10:05:00Z'),
        },
      ],
    };

    await service.saveWorkoutLog(log);

    expect(calls.length).toBe(2);
    expect(calls[0].table).toBe('workout_logs');
    expect(calls[0].onConflict).toBe('id');
    expect(calls[0].payload.id).toBe('w-123');
    expect(calls[1].table).toBe('set_logs');
    expect(calls[1].onConflict).toBe('id');
    expect(calls[1].payload[0].id).toBe('s-123');
    expect(calls[1].payload[0].workout_log_id).toBe('w-123');
  });

  it('should throw when workout_logs upsert fails and NOT attempt set_logs upsert', async () => {
    const tablesCalled: string[] = [];
    const mockSb = {
      from: vi.fn((table: string) => {
        tablesCalled.push(table);
        return {
          upsert: vi.fn(() => Promise.resolve({ error: { message: 'RLS denied' } })),
        };
      }),
    };
    (service as any).sb = mockSb;

    const log: WorkoutLog = {
      id: 'w-err',
      clientId: 'c-1',
      assignedRoutineId: 'ar-1',
      dayId: 'd-1',
      loggedDate: new Date('2026-12-26T10:00:00Z'),
      completed: true,
      sets: [
        {
          id: 's-err',
          exerciseId: 'ex-1',
          exerciseName: 'Sentadilla',
          setNumber: 1,
          weightKg: 100,
          repsDone: 5,
          completedAt: new Date(),
        },
      ],
    };

    await expect(service.saveWorkoutLog(log)).rejects.toEqual({ message: 'RLS denied' });
    expect(tablesCalled).toEqual(['workout_logs']);
  });

  it('should throw when set_logs upsert fails instead of swallowing errors', async () => {
    const mockSb = {
      from: vi.fn((table: string) => ({
        upsert: vi.fn(() => {
          if (table === 'workout_logs') return Promise.resolve({ error: null });
          return Promise.resolve({ error: { message: 'set_logs RLS denied' } });
        }),
      })),
    };
    (service as any).sb = mockSb;

    const log: WorkoutLog = {
      id: 'w-ok',
      clientId: 'c-1',
      assignedRoutineId: 'ar-1',
      dayId: 'd-1',
      loggedDate: new Date('2026-12-26T10:00:00Z'),
      completed: true,
      sets: [
        {
          id: 's-err',
          exerciseId: 'ex-1',
          exerciseName: 'Sentadilla',
          setNumber: 1,
          weightKg: 100,
          repsDone: 5,
          completedAt: new Date(),
        },
      ],
    };

    await expect(service.saveWorkoutLog(log)).rejects.toEqual({ message: 'set_logs RLS denied' });
  });
});

