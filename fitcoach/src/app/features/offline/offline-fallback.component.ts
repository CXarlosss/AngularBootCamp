import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-offline-fallback',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="offline-screen">
      <div class="offline-card">
        <div class="offline-icon" aria-hidden="true">📡</div>
        <h1 class="offline-title">Modo Sin Conexión</h1>
        <p class="offline-lead">
          No tienes conexión a internet en este momento, pero <strong>FitCoach sigue funcionando</strong>.
        </p>
        <p class="offline-details">
          Tus rutinas, historial y datos guardados en el dispositivo siguen disponibles. 
          Cualquier serie que registres se guardará localmente y se sincronizará con tu entrenador 
          automáticamente cuando recuperes cobertura.
        </p>
        <div class="offline-actions">
          <a routerLink="/client/workout" class="btn-primary">
            Ir a mi entrenamiento
          </a>
          <button type="button" class="btn-secondary" (click)="retry()">
            Reintentar conexión
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .offline-screen {
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: var(--bg, #080a0f);
      color: var(--text, #f8fafc);
    }

    .offline-card {
      max-width: 440px;
      width: 100%;
      background: var(--surface, #11141b);
      border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
      border-radius: 24px;
      padding: 32px 24px;
      text-align: center;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
    }

    .offline-icon {
      font-size: 48px;
      margin-bottom: 16px;
    }

    .offline-title {
      font-size: 22px;
      font-weight: 700;
      margin: 0 0 12px;
    }

    .offline-lead {
      font-size: 15px;
      color: var(--text, #f8fafc);
      margin: 0 0 12px;
      line-height: 1.5;
    }

    .offline-details {
      font-size: 13px;
      color: var(--text-muted, #94a3b8);
      margin: 0 0 24px;
      line-height: 1.5;
    }

    .offline-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--accent);
      color: var(--accent-contrast, #ffffff);
      padding: 12px 20px;
      min-height: var(--touch-target-min, 44px);
      box-sizing: border-box;
      border-radius: var(--radius-md, 12px);
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      transition: background var(--duration-fast, 150ms) ease;
    }

    .btn-primary:focus-visible {
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, var(--accent));
      outline-offset: var(--focus-ring-offset, 2px);
    }

    .btn-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: 1px solid var(--border);
      color: var(--text);
      padding: 12px 20px;
      min-height: var(--touch-target-min, 44px);
      box-sizing: border-box;
      border-radius: var(--radius-md, 12px);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: background var(--duration-fast, 150ms) ease, border-color var(--duration-fast, 150ms) ease;
    }

    .btn-secondary:focus-visible {
      outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, var(--accent));
      outline-offset: var(--focus-ring-offset, 2px);
    }
  `]
})
export class OfflineFallbackComponent {
  retry(): void {
    window.location.reload();
  }
}
