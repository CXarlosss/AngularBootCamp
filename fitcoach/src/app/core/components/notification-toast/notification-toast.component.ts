import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { NotificationService } from '../../services/notification.service';
import { trigger, style, animate, transition } from '@angular/animations';
import { FcIconComponent, FcIconName } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'app-notification-toast',
  standalone: true,
  imports: [CommonModule, FcIconComponent],
  animations: [
    trigger('toast', [
      transition(':enter', [
        style({ transform: 'translateY(-100%)', opacity: 0 }),
        animate('250ms cubic-bezier(0.4,0,0.2,1)',
          style({ transform: 'translateY(0)', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('200ms ease-in',
          style({ transform: 'translateY(-100%)', opacity: 0 }))
      ]),
    ])
  ],
  template: `
    @if (svc.activeToast(); as toast) {
      <aside
        class="toast"
        [@toast]
        role="status"
        aria-live="polite">
        <button
          type="button"
          class="toast-action"
          (click)="onTap(toast)"
          [attr.aria-label]="toast.title + ': ' + toast.body">
          <span class="toast-icon">
            <fc-icon [name]="iconFor(toast.type)" [size]="20" aria-hidden="true"></fc-icon>
          </span>
          <div class="toast-body">
            <p class="toast-title">{{ toast.title }}</p>
            <p class="toast-msg">{{ toast.body }}</p>
          </div>
        </button>
        <button
          type="button"
          class="toast-close"
          (click)="svc.dismissToast()"
          aria-label="Cerrar notificación">
          <fc-icon name="x" [size]="18" aria-hidden="true"></fc-icon>
        </button>
      </aside>
    }
  `,
  styles: [`
    :host {
      position: fixed;
      top: calc(env(safe-area-inset-top, 0px) + 12px);
      left: 12px; right: 12px;
      max-width: 480px;
      margin: 0 auto;
      z-index: 9999;
      pointer-events: none;
    }
    .toast {
      display: flex; align-items: center; gap: 8px;
      background: var(--surface-2, #161b26);
      border: 1px solid var(--border, rgba(255,255,255,0.1));
      border-radius: var(--radius-md, 14px); padding: 6px 10px;
      box-shadow: var(--shadow-lg, 0 8px 32px rgba(0,0,0,.3));
      pointer-events: all;
    }
    .toast-action {
      display: flex; align-items: center; gap: 12px;
      background: transparent; border: none; text-align: left;
      flex: 1; min-width: 0; padding: 6px;
      color: inherit; cursor: pointer; border-radius: 8px;
    }
    .toast-action:focus-visible {
      outline: 2px solid var(--accent, #0F6E56);
    }
    .toast-icon {
      color: var(--accent-vibrant, #10B981);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .toast-body { flex: 1; min-width: 0; }
    .toast-title {
      font-size: var(--font-size-sm, 0.8125rem); font-weight: 600;
      color: var(--text, #fff);
      margin: 0 0 2px; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis;
    }
    .toast-msg {
      font-size: var(--font-size-xs, 0.75rem); color: var(--text-muted, #94a3b8);
      margin: 0; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis;
    }
    .toast-close {
      background: none; border: none;
      color: var(--text-subtle, #64748b);
      cursor: pointer; padding: 8px;
      min-width: 44px; min-height: 44px;
      display: flex; align-items: center; justify-content: center;
      border-radius: 8px;
    }
    .toast-close:hover { color: var(--text, #fff); }
    .toast-close:focus-visible { outline: 2px solid var(--accent, #0F6E56); }
  `]
})
export class NotificationToastComponent {
  readonly svc = inject(NotificationService);
  private router = inject(Router);

  iconFor(type: string): FcIconName {
    const icons: Record<string, FcIconName> = {
      workout_completed: 'dumbbell',
      routine_assigned:  'clipboard-list',
      new_message:       'message-square',
      coach_feedback:    'award',
    };
    return icons[type] ?? 'bell';
  }

  onTap(toast: any) {
    this.svc.dismissToast();
    const routes: Record<string, string> = {
      workout_completed: '/coach/dashboard',
      routine_assigned:  '/client/dashboard',
      new_message:       '/chat',
      coach_feedback:    '/client/progress',
    };
    this.router.navigate([routes[toast.type] ?? '/dashboard']);
  }
}
