import { Component, Input, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import { UnreadMessagesService } from '../../../../messages/unread-messages.service';

@Component({
  selector: 'app-client-card',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  template: `
    <a class="client-card" [routerLink]="['/coach/client', client.id]">

      <!-- Avatar + badge no leídos -->
      <div class="avatar-wrap">
        <div class="avatar" [class.active]="client.activeToday">
          {{ initials() }}
        </div>
        @if (unread() > 0) {
          <span class="unread-badge">{{ unread() > 9 ? '9+' : unread() }}</span>
        }
      </div>

      <!-- Info -->
      <div class="client-info">
        <div class="client-name-row">
          <span class="client-name">{{ client.full_name || client.name }}</span>
          <span class="status-pill" [class]="statusInfo().class">{{ statusInfo().label }}</span>
        </div>
        <span class="client-sub">{{ client.activeRoutine ?? 'Sin rutina' }}</span>
      </div>

      <!-- Estado derecho -->
      <div class="client-right">
        <span class="adherence" [class.high]="(client.adherence ?? 0) >= 80" [class.low]="(client.adherence ?? 0) < 60">
          {{ client.adherence ?? 0 }}%
        </span>
        <span class="last-active">{{ (client.lastWorkout || client.lastActive) | date:'d MMM' : '' : 'es' }}</span>
      </div>

    </a>
  `,
  styles: [`
    .client-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px 16px;
      border-bottom: 0.5px solid rgba(255,255,255,0.05);
      text-decoration: none;
      color: inherit;
      transition: background 0.1s;
      cursor: pointer;
    }
    .client-card:hover { background: rgba(255,255,255,0.03); }

    .client-card:focus-visible {
      outline: 2px solid var(--accent, #0F6E56);
      outline-offset: -2px;
    }

    .client-name-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .status-pill {
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 600;
      padding: 1px 7px;
      border-radius: var(--radius-full, 9999px);
      letter-spacing: 0.02em;
      line-height: 1.4;
    }

    .status-active,
    .status-good {
      background: rgba(16, 185, 129, 0.15);
      color: var(--accent-vibrant, #10B981);
    }

    .status-risk {
      background: rgba(185, 28, 28, 0.15);
      color: var(--danger, #B91C1C);
    }

    .status-normal {
      background: var(--surface-2, rgba(255,255,255,0.06));
      color: var(--text-subtle, #94a3b8);
    }

    .avatar-wrap { position: relative; flex-shrink: 0; }

    .avatar {
      width: 42px; height: 42px;
      border-radius: 50%;
      background: rgba(255,255,255,0.05);
      display: flex; align-items: center; justify-content: center;
      font-size: 14px; font-weight: 500;
      color: #888;
      border: 0.5px solid rgba(255,255,255,0.1);
    }
    .avatar.active {
      background: #0d2d1e;
      color: var(--accent-vibrant, #10B981);
      border-color: var(--accent-vibrant, #10B981);
    }

    .unread-badge {
      position: absolute;
      top: -3px; right: -3px;
      min-width: 18px; height: 18px;
      background: var(--danger, #B91C1C);
      color: #fff;
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 500;
      border-radius: 9px;
      display: flex; align-items: center; justify-content: center;
      padding: 0 4px;
      border: 2px solid var(--border);
      animation: pop 0.2s ease-out;
    }

    @keyframes pop {
      0%   { transform: scale(0); }
      70%  { transform: scale(1.2); }
      100% { transform: scale(1); }
    }

    .client-info {
      flex: 1;
      display: flex; flex-direction: column; gap: 2px;
    }
    .client-name { font-size: 14px; font-weight: 500; color: white; }
    .client-sub  { font-size: 12px; color: #666; }

    .client-right {
      display: flex; flex-direction: column; align-items: flex-end; gap: 2px;
    }
    .adherence { font-size: 14px; font-weight: 500; }
    .adherence.high { color: var(--accent-vibrant, #10B981); }
    .adherence.low  { color: var(--danger, #B91C1C); }
    .last-active { font-size: var(--font-size-xs, 0.75rem); color: #444; }
  `]
})
export class ClientCardComponent {
  @Input({ required: true }) client!: any;

  private unreadSvc = inject(UnreadMessagesService);

  unread = computed(() => this.unreadSvc.unread()[this.client.id] ?? 0);

  initials = computed(() => {
    const name = this.client.full_name || this.client.name || 'Atleta';
    return name
      .split(' ')
      .map((w: string) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  });

  statusInfo = computed(() => {
    const c = this.client;
    if (c.activeToday) {
      return { status: 'active', label: 'Activo hoy', class: 'status-active' };
    }
    const adh = c.adherence ?? 0;
    if (adh >= 80) {
      return { status: 'good', label: 'Buen ritmo', class: 'status-good' };
    }
    if (adh < 60) {
      return { status: 'risk', label: 'En riesgo', class: 'status-risk' };
    }
    return { status: 'normal', label: 'Regular', class: 'status-normal' };
  });
}
