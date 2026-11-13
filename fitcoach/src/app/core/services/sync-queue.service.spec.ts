import { TestBed } from '@angular/core/testing';
import { SyncQueueService } from './sync-queue.service';
import { OfflineStorageService } from './offline-storage.service';

describe('SyncQueueService', () => {
  let service: SyncQueueService;
  let mockStorage: any;

  beforeEach(() => {
    let memoryQueue: any[] = [];

    mockStorage = {
      addItem: jasmine.createSpy('addItem').and.callFake((storeName: string, item: any) => {
        const withId = { ...item, id: memoryQueue.length + 1 };
        memoryQueue.push(withId);
        return Promise.resolve(withId.id);
      }),
      getAll: jasmine.createSpy('getAll').and.callFake((storeName: string) => {
        return Promise.resolve([...memoryQueue]);
      }),
      deleteItem: jasmine.createSpy('deleteItem').and.callFake((storeName: string, id: any) => {
        memoryQueue = memoryQueue.filter(item => item.id !== id);
        return Promise.resolve();
      })
    };

    TestBed.configureTestingModule({
      providers: [
        SyncQueueService,
        { provide: OfflineStorageService, useValue: mockStorage }
      ]
    });

    service = TestBed.inject(SyncQueueService);
  });

  it('should be created and report initial online status', () => {
    expect(service).toBeTruthy();
    expect(typeof service.isOnline()).toBe('boolean');
    expect(service.isSyncing()).toBe(false);
  });

  it('should enqueue items into offline storage with timestamp and attempts', async () => {
    const payload = {
      workout: { id: 'w-1', client_id: 'c-1' },
      sets: [],
      xp: { daysXp: 100, setsXp: 50, progressXp: 0 }
    };

    // Evitar que intente procesar la cola durante el test de encolado
    spyOn(service, 'checkConnectionDynamic').and.returnValue(Promise.resolve(false));

    await service.enqueue('workout_session', payload);

    expect(mockStorage.addItem).toHaveBeenCalledWith(
      'sync_queue',
      jasmine.objectContaining({
        type: 'workout_session',
        payload,
        attempts: 0
      })
    );
  });

  it('should skip urgent flush if queue is larger than threshold', async () => {
    const dummyItems = Array.from({ length: 25 }, (_, i) => ({ id: i, type: 'data', payload: {} }));
    mockStorage.getAll.and.returnValue(Promise.resolve(dummyItems));

    const processSpy = spyOn(service, 'processQueue');

    await service.attemptUrgentFlush();

    expect(processSpy).not.toHaveBeenCalled();
  });
});

