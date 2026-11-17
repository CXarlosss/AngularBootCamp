import { Component, inject, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { NotificationService } from '../../services/notification.service';
import { FcIconComponent, FcIconName } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [CommonModule, FcIconComponent],
  template: `
    <button
      type="button"
      class="bell-btn"
      (click)="togglePanel()"
      aria-label="Notificaciones"
      [attr.aria-expanded]="open()"
      aria-haspopup="true">
      <fc-icon name="bell" [size]="18" aria-hidden="true"></fc-icon>
      @if (svc.unreadCount() > 0) {
        <span class="bell-badge" aria-label="{{ svc.unreadCount() }} notificaciones sin leer">
          {{ svc.unreadCount() > 9 ? '9+' : svc.unreadCount() }}
        </span>
      }
    </button>

    @if (open()) {
      <button
        type="button"
        class="panel-backdrop"
        (click)="togglePanel()"
        aria-label="Cerrar panel de notificaciones">
      </button>

      <div class="notif-panel" role="region" aria-label="Panel de notificaciones">
        <div class="panel-header">
          <span class="panel-title">Notificaciones</span>
          @if (svc.unreadCount() > 0) {
            <button type="button" class="mark-all" (click)="svc.markAllRead()">
              Marcar todas leídas
            </button>
          }
        </div>

        @if (!svc.notifications().length) {
          <div class="empty-notifs">
            <fc-icon name="bell" [size]="28" aria-hidden="true"></fc-icon>
            <p>Sin notificaciones</p>
          </div>
        } @else {
          <div class="notif-list" role="feed">
            @for (n of svc.notifications(); track n.id) {
              <button
                type="button"
                class="notif-item"
                [class.unread]="!n.read_at"
                (click)="onNotifClick(n)">
                <span class="notif-icon">
                  <fc-icon [name]="iconFor(n.type)" [size]="18" aria-hidden="true"></fc-icon>
                </span>
                <div class="notif-body">
                  <p class="notif-title">{{ n.title }}</p>
                  <p class="notif-msg">{{ n.body }}</p>
                  <p class="notif-time">{{ timeAgo(n.created_at) }}</p>
                </div>
                @if (!n.read_at) {
                  <span class="unread-dot" aria-label="No leída"></span>
                }
              </button>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host { position: relative; display: inline-block; }
    .bell-btn {
      width: 40px; height: 40px; border-radius: 50%;
      border: 1px solid var(--border, rgba(255,255,255,0.1));
      background: var(--surface, #13151e);
      color: var(--text, #f8fafc);
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; position: relative;
      transition: background var(--duration-fast, 150ms) ease, border-color var(--duration-fast, 150ms) ease;
    }
    .bell-btn:hover {
      background: var(--surface-hover, #1f2430);
      border-color: var(--border-hover, rgba(255,255,255,0.16));
    }
    .bell-btn:focus-visible {
      outline: 2px solid var(--accent, #0F6E56);
      outline-offset: 2px;
    }
    .bell-badge {
      position: absolute; top: -4px; right: -4px;
      min-width: 18px; height: 18px;
      background: var(--danger, #B91C1C); color: #fff;
      font-size: var(--font-size-xs, 0.75rem); font-weight: 600;
      border-radius: var(--radius-full, 9999px); display: flex;
      align-items: center; justify-content: center;
      padding: 0 4px;
      border: 2px solid var(--bg, #080a0f);
      animation: pop .2s ease-out;
    }
    .panel-backdrop {
      position: fixed; inset: 0; z-index: 200;
      background: transparent; border: none; cursor: default;
      width: 100vw; height: 100vh;
    }
    .notif-panel {
      position: absolute; right: 0; top: 48px;
      width: 320px; max-height: 420px;
      background: var(--surface, #13151e);
      border: 1px solid var(--border, rgba(255,255,255,0.1));
      border-radius: var(--radius-lg, 16px);
      box-shadow: var(--shadow-lg, 0 8px 32px rgba(0,0,0,.3));
      z-index: 201; overflow: hidden;
      display: flex; flex-direction: column;
    }
    .panel-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 12px 16px;
      border-bottom: 1px solid var(--border, rgba(255,255,255,0.05));
      flex-shrink: 0;
    }
    .panel-title { font-size: var(--font-size-sm, 0.8125rem); font-weight: 600; color: var(--text, #fff); }
    .mark-all {
      font-size: var(--font-size-xs, 0.75rem);
      color: var(--accent-vibrant, #10B981);
      background: none; border: none; cursor: pointer;
      padding: 4px; border-radius: 4px;
    }
    .mark-all:focus-visible { outline: 2px solid var(--accent, #0F6E56); }
    .notif-list { overflow-y: auto; flex: 1; }
    .notif-item {
      display: flex; gap: 10px; align-items: flex-start;
      padding: 12px 16px; width: 100%; text-align: left;
      background: none; border: none;
      border-bottom: 1px solid var(--border, rgba(255,255,255,0.03));
      cursor: pointer; transition: background .1s;
      box-sizing: border-box;
    }
    .notif-item:hover { background: rgba(255,255,255,0.04); }
    .notif-item.unread { background: rgba(16, 185, 129, 0.08); }
    .notif-item:focus-visible { outline: 2px inset var(--accent, #0F6E56); }
    .notif-icon { color: var(--accent-vibrant, #10B981); flex-shrink: 0; margin-top: 2px; }
    .notif-body { flex: 1; min-width: 0; }
    .notif-title { font-size: var(--font-size-sm, 0.8125rem); font-weight: 500; color: var(--text, #fff); margin: 0 0 2px; }
    .notif-msg   { font-size: var(--font-size-xs, 0.75rem); color: var(--text-muted, #94a3b8); margin: 0 0 4px; }
    .notif-time  { font-size: var(--font-size-xs, 0.75rem); color: var(--text-subtle, #64748b); margin: 0; }
    .unread-dot  { width: 8px; height: 8px; border-radius: 50%; background: var(--accent-vibrant, #10B981); flex-shrink: 0; margin-top: 5px; }
    .empty-notifs {
      display: flex; flex-direction: column; align-items: center;
      gap: 8px; padding: 32px; color: var(--text-subtle, #64748b);
      font-size: var(--font-size-sm, 0.8125rem);
    }
    @keyframes pop { 0%{transform:scale(0)} 70%{transform:scale(1.2)} 100%{transform:scale(1)} }
  `]
})
export class NotificationBellComponent {
  readonly svc = inject(NotificationService);
  private router = inject(Router);
  open = signal(false);

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.open()) {
      this.open.set(false);
    }
  }

  togglePanel() { this.open.update(v => !v); }

  iconFor(type: string): FcIconName {
    const icons: Record<string, FcIconName> = {
      workout_completed: 'dumbbell',
      routine_assigned:  'clipboard-list',
      new_message:       'message-square',
      coach_feedback:    'award',
    };
    return icons[type] ?? 'bell';
  }

  onNotifClick(n: any) {
    this.svc.markRead(n.id);
    this.open.set(false);
    
    const routes: Record<string, string> = {
      workout_completed: '/coach/dashboard',
      routine_assigned:  '/client/dashboard',
      new_message:       '/chat',
      coach_feedback:    '/client/progress',
    };
    this.router.navigate([routes[n.type] ?? '/dashboard']);
  }

  timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1)  return 'ahora';
    if (mins < 60) return `hace ${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)  return `hace ${hrs}h`;
    return `hace ${Math.floor(hrs / 24)}d`;
  }
}
