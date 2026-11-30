import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PwaService } from '../../../core/services/pwa.service';

@Component({
  selector: 'app-pwa-prompt',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- 1. Notificación accesible de actualización disponible -->
    @if (pwa.updateAvailable()) {
      <aside class="pwa-update-bar" role="status" aria-live="polite">
        <div class="update-content">
          <span class="update-icon" aria-hidden="true">🚀</span>
          <div class="update-text">
            <strong>Nueva versión disponible</strong>
            <span>Actualiza para disfrutar de las últimas mejoras</span>
          </div>
        </div>
        <div class="update-actions">
          <button type="button" class="btn-reload" (click)="pwa.applyUpdate()">
            Recargar
          </button>
          <button type="button" class="btn-dismiss" (click)="pwa.dismissUpdate()" aria-label="Cerrar aviso de actualización">
            ✕
          </button>
        </div>
      </aside>
    }

    <!-- 2. Modal de instrucciones para iOS Safari -->
    @if (pwa.showIosInstructions()) {
      <div class="ios-modal-backdrop" role="presentation">
        <div class="ios-modal" role="dialog" aria-modal="true" aria-labelledby="ios-title">
          <div class="ios-modal-header">
            <h2 id="ios-title" class="ios-title">Instalar FitCoach en iPhone / iPad</h2>
            <button type="button" class="btn-close-icon" (click)="pwa.closeIosInstructions()" aria-label="Cerrar ventana">
              ✕
            </button>
          </div>
          <p class="ios-desc">Instala la app en tu pantalla de inicio para una experiencia completa a pantalla completa y sin conexión:</p>
          
          <ol class="ios-steps">
            <li>Toca el botón <strong>Compartir</strong> <span class="share-icon" aria-hidden="true">⎋</span> en la barra de Safari.</li>
            <li>Desliza hacia abajo y selecciona <strong>Añadir a pantalla de inicio</strong> <span>➕</span>.</li>
            <li>Pulsa <strong>Añadir</strong> en la esquina superior derecha.</li>
          </ol>

          <button type="button" class="btn-ios-close" (click)="pwa.closeIosInstructions()">
            Entendido
          </button>
        </div>
      </div>
    }
  `,
  styles: [`
    /* ── Barra de actualización accesible ── */
    .pwa-update-bar {
      position: fixed;
      bottom: calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + 12px);
      left: 16px;
      right: 16px;
      max-width: 480px;
      margin: 0 auto;
      z-index: 9999;
      background: var(--surface-2, #181d27);
      border: 1px solid var(--accent, #10B981);
      box-shadow: var(--shadow-lg, 0 10px 30px rgba(0, 0, 0, 0.4));
      border-radius: var(--radius-md, 14px);
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      color: var(--text, #f8fafc);
      animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @media (min-width: 768px) {
      .pwa-update-bar {
        bottom: 24px;
      }
    }

    @keyframes slideUp {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .update-content {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .update-icon {
      font-size: 24px;
    }

    .update-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .update-text strong {
      font-size: 14px;
      font-weight: 600;
    }

    .update-text span {
      font-size: 12px;
      color: var(--text-muted, #94a3b8);
    }

    .update-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-reload {
      background: var(--accent);
      color: var(--accent-contrast, #ffffff);
      border: none;
      padding: 8px 16px;
      min-height: var(--touch-target-min, 44px);
      border-radius: var(--radius-sm, 8px);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      transition: opacity 0.2s;
    }
    .btn-reload:hover { opacity: 0.9; }
    .btn-reload:focus-visible {
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, var(--accent));
      outline-offset: var(--focus-ring-offset, 2px);
    }

    .btn-dismiss {
      background: transparent;
      border: none;
      color: var(--text-muted, #94a3b8);
      font-size: 16px;
      cursor: pointer;
      padding: 8px 12px;
      min-width: var(--touch-target-min, 44px);
      min-height: var(--touch-target-min, 44px);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      box-sizing: border-box;
    }
    .btn-dismiss:focus-visible {
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, var(--accent));
      outline-offset: var(--focus-ring-offset, 2px);
    }

    /* ── Modal iOS ── */
    .ios-modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      z-index: 10000;
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }

    .ios-modal {
      background: var(--surface, #11141b);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.1));
      border-radius: 24px 24px 0 0;
      width: 100%;
      max-width: 500px;
      padding: 24px 20px calc(24px + env(safe-area-inset-bottom, 0px));
      color: var(--text, #f8fafc);
      animation: modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes modalSlideUp {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }

    .ios-modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    .btn-close-icon {
      background: transparent;
      border: none;
      color: var(--text-muted, #94a3b8);
      font-size: 18px;
      cursor: pointer;
      padding: 8px 12px;
      min-width: var(--touch-target-min, 44px);
      min-height: var(--touch-target-min, 44px);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      box-sizing: border-box;
    }
    .btn-close-icon:focus-visible {
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, var(--accent));
      outline-offset: var(--focus-ring-offset, 2px);
    }

    .ios-title {
      font-size: 18px;
      font-weight: 700;
      margin: 0;
    }

    .ios-desc {
      font-size: 14px;
      color: var(--text-muted, #94a3b8);
      margin: 0 0 16px;
      line-height: 1.4;
    }

    .ios-steps {
      margin: 0 0 20px;
      padding-left: 20px;
      font-size: 14px;
      line-height: 1.6;
    }

    .btn-ios-close {
      width: 100%;
      background: var(--accent);
      color: var(--accent-contrast, #ffffff);
      border: none;
      padding: 12px;
      min-height: var(--touch-target-min, 44px);
      border-radius: var(--radius-md, 12px);
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
    }
    .btn-ios-close:focus-visible {
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, var(--accent));
      outline-offset: var(--focus-ring-offset, 2px);
    }
  `]
})
export class PwaPromptComponent {
  readonly pwa = inject(PwaService);
}
