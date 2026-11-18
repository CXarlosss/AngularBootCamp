import { TestBed } from '@angular/core/testing';
import { PwaService } from './pwa.service';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';

describe('PwaService', () => {
  let service: PwaService;
  let mockSwUpdate: {
    isEnabled: boolean;
    versionUpdates: Subject<VersionEvent>;
    activateUpdate: () => Promise<boolean>;
  };
  let versionUpdates$: Subject<VersionEvent>;

  beforeEach(() => {
    versionUpdates$ = new Subject<VersionEvent>();
    mockSwUpdate = {
      isEnabled: true,
      versionUpdates: versionUpdates$,
      activateUpdate: () => Promise.resolve(true)
    };

    TestBed.configureTestingModule({
      providers: [
        PwaService,
        { provide: SwUpdate, useValue: mockSwUpdate }
      ]
    });

    service = TestBed.inject(PwaService);
  });

  it('should be created and initialize signals', () => {
    expect(service).toBeTruthy();
    expect(service.updateAvailable()).toBe(false);
  });

  it('should detect when update is available via versionUpdates', () => {
    versionUpdates$.next({ type: 'VERSION_READY', currentVersion: {}, latestVersion: {} });
    expect(service.updateAvailable()).toBe(true);
  });

  it('should dismiss update', () => {
    service.updateAvailable.set(true);
    service.dismissUpdate();
    expect(service.updateAvailable()).toBe(false);
  });
});
