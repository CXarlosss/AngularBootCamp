import { Component, inject } from '@angular/core';
import { SyncQueueService } from '../../../core/services/sync-queue.service';

@Component({
  selector: 'app-offline-indicator',
  standalone: true,
  template: `
    @if (status() === 'offline') {
      <div class="sync-banner offline-banner" role="status" aria-live="polite">
        <span class="icon" aria-hidden="true">📴</span>
        <span class="text">
          @if (pendingWorkoutsCount() > 0) {
            Sin conexión. {{ pendingWorkoutsCount() }}
            {{ pendingWorkoutsCount() === 1 ? 'entrenamiento guardado' : 'entrenamientos guardados' }}
            en este dispositivo.
          } @else {
            Sin conexión. Los datos se guardarán localmente.
          }
        </span>
      </div>
    } @else if (status() === 'syncing') {
      <div class="sync-banner syncing-banner" role="status" aria-live="polite">
        <span class="spinner" aria-hidden="true"></span>
        <span class="text">
          @if (pendingWorkoutsCount() > 0) {
            Sincronizando {{ pendingWorkoutsCount() }}
            {{ pendingWorkoutsCount() === 1 ? 'entrenamiento' : 'entrenamientos' }}...
          } @else {
            Sincronizando {{ pendingCount() }} pendientes...
          }
        </span>
      </div>
    } @else if (status() === 'error') {
      <div class="sync-banner error-banner" role="alert" aria-live="assertive">
        <span class="icon" aria-hidden="true">⚠️</span>
        <span class="text">
          No se pudo sincronizar {{ failedWorkoutsCount() }}
          {{ failedWorkoutsCount() === 1 ? 'entrenamiento' : 'entrenamientos' }}.
          Tus series siguen a salvo en este dispositivo.
        </span>
        <button type="button" class="retry-btn" (click)="retry()">
          Reintentar
        </button>
      </div>
    } @else if (status() === 'pending') {
      <div class="sync-banner pending-banner" role="status" aria-live="polite">
        <span class="icon" aria-hidden="true">⏳</span>
        <span class="text">
          {{ pendingWorkoutsCount() }}
          {{ pendingWorkoutsCount() === 1 ? 'entrenamiento pendiente' : 'entrenamientos pendientes' }}
          de sincronizar.
        </span>
        <button type="button" class="retry-btn" (click)="retry()">
          Sincronizar
        </button>
      </div>
    }
  `,
  styles: [`
    .sync-banner {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px;
      text-align: center;
      font-size: 13px;
      font-weight: 500;
      z-index: 9999;
      animation: slideDown 0.25s ease;
      display: flex;
      justify-content: center;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px 10px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);
    }

    .offline-banner {
      background: var(--warning, #D97706);
      color: var(--warning-contrast, #ffffff);
    }

    .syncing-banner {
      background: var(--info, #0284C7);
      color: var(--info-contrast, #ffffff);
    }

    .error-banner {
      background: var(--danger, #DC2626);
      color: #ffffff;
    }

    .pending-banner {
      background: var(--warning, #B45309);
      color: #ffffff;
    }

    .retry-btn {
      background: rgba(255, 255, 255, 0.2);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.65);
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      min-height: 28px;
      transition: background 0.15s ease;
    }

    .retry-btn:hover,
    .retry-btn:focus-visible {
      background: rgba(255, 255, 255, 0.32);
      outline: 2px solid #ffffff;
      outline-offset: 1px;
    }

    .spinner {
      width: 15px;
      height: 15px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-radius: 50%;
      border-top-color: currentColor;
      animation: spin 1s linear infinite;
      flex-shrink: 0;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes slideDown { from { transform: translateY(-100%); } to { transform: translateY(0); } }
  `]
})
export class OfflineIndicatorComponent {
  private syncQueue = inject(SyncQueueService);

  protected status = this.syncQueue.status;
  protected pendingCount = this.syncQueue.pendingCount;
  protected pendingWorkoutsCount = this.syncQueue.pendingWorkoutsCount;
  protected failedWorkoutsCount = this.syncQueue.failedWorkoutsCount;

  protected retry(): void {
    void this.syncQueue.retryFailed();
  }
}
