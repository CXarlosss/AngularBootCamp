import { TestBed } from '@angular/core/testing';
import { RankService, RANKS, DIVISIONS } from './rank.service';
import { SupabaseService } from '../supabase.service';
import { AuthService } from '../auth/auth.service';
import { signal } from '@angular/core';

describe('RankService', () => {
  let service: RankService;
  let mockSb: any;
  let mockAuth: any;

  beforeEach(() => {
    mockSb = {
      from: () => mockSb,
      select: () => mockSb,
      eq: () => mockSb,
      maybeSingle: () => Promise.resolve({ data: null, error: null }),
      rpc: () => Promise.resolve({ data: null, error: null })
    };
    mockSb.client = mockSb;

    mockAuth = {
      user: signal({ id: 'test-user-id' }),
      profile: signal({ id: 'test-user-id', full_name: 'Test Athlete' })
    };

    TestBed.configureTestingModule({
      providers: [
        RankService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: mockAuth }
      ]
    });

    service = TestBed.inject(RankService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('calcFullRank', () => {
    it('should calculate Recruit IV for 0 XP', () => {
      const full = service.calcFullRank(0);
      expect(full.rank.id).toBe('recruit');
      expect(full.rank.level).toBe(0);
      expect(full.divLabel).toBe('IV');
      expect(full.division).toBe(0);
      expect(full.pct).toBe(0);
    });

    it('should calculate Recruit III for 125 XP', () => {
      const full = service.calcFullRank(125);
      expect(full.rank.id).toBe('recruit');
      expect(full.divLabel).toBe('III');
      expect(full.division).toBe(1);
    });

    it('should calculate Legionary IV for 500 XP', () => {
      const full = service.calcFullRank(500);
      expect(full.rank.id).toBe('legionary');
      expect(full.rank.level).toBe(1);
      expect(full.divLabel).toBe('IV');
      expect(full.division).toBe(0);
    });

    it('should calculate Zeus IV for 30000 XP', () => {
      const full = service.calcFullRank(30000);
      expect(full.rank.id).toBe('zeus');
      expect(full.rank.level).toBe(5);
      expect(full.divLabel).toBe('IV');
    });

    it('should cap Zeus at division I (100%) when XP exceeds max threshold', () => {
      const full = service.calcFullRank(150000);
      expect(full.rank.id).toBe('zeus');
      expect(full.divLabel).toBe('I');
      expect(full.pct).toBe(100);
      expect(full.nextLabel).toBeNull();
    });
  });

  describe('awardWorkoutXP via server RPC', () => {
    it('should call award_workout_xp with workout_log_id and update signals with server response', async () => {
      const rpcPayload = {
        xpTotal: 262,
        rankLevel: 0,
        daysXp: 10,
        setsXp: 2,
        progressXp: 250,
        awardedXp: 262,
        alreadyAwarded: false
      };

      const spy = spyOn(mockSb, 'rpc').and.returnValue(Promise.resolve({ data: rpcPayload, error: null }));

      service.athleteRank.set({
        xpTotal: 0,
        rankLevel: 0,
        daysXp: 0,
        setsXp: 0,
        progressXp: 0
      });

      await service.awardWorkoutXP('workout-uuid-1');

      expect(spy).toHaveBeenCalledWith('award_workout_xp', {
        p_workout_log_id: 'workout-uuid-1'
      });

      expect(service.athleteRank()?.xpTotal).toBe(262);
      expect(service.athleteRank()?.progressXp).toBe(250);
    });
  });
});

