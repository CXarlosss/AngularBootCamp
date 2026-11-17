import {
  Component, inject, signal, effect,
  ChangeDetectionStrategy, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { CoachService } from '../../../core/services/coach.service';
import { AuthService }  from '../../../core/auth/auth.service';
import { Profile }      from '../../../core/models/profile.model';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-coach-clients',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, FcIconComponent],
  template: `
    <div class="clients-page">
      <div class="page-header">
        <h1 class="page-title">Mis clientes</h1>
        <a class="btn-invite" routerLink="/coach/invite-codes">
          <fc-icon name="plus" [size]="16" aria-hidden="true"></fc-icon>
          <span>Invitar cliente</span>
        </a>
      </div>

      @if (loading()) {
        <div class="loading">Cargando...</div>
      }

      <div class="clients-grid">
        @for (client of clients(); track client.id) {
          <a class="client-card" routerLink="/coach/routine-builder">
            <div class="client-av">{{ initials(client.fullName) }}</div>
            <div class="client-info">
              <span class="client-name">{{ client.fullName }}</span>
              <span class="client-meta">Cliente activo</span>
            </div>
            <span class="btn-routine">
              Asignar rutina
            </span>
          </a>
        }
      </div>

      @if (!loading() && clients().length === 0) {
        <div class="empty">
          <p>Aún no tienes clientes vinculados.</p>
          <a class="btn-invite" routerLink="/coach/invite-codes">
            Compartir código de invitación
          </a>
        </div>
      }
    </div>
  `,
  styles: [`
    .clients-page { padding: 24px; background: #0f1117; min-height: 100vh; color: var(--text-muted); }
    .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
    .page-title { font-size: 20px; font-weight: 500; color: #fff; margin: 0; }
    .btn-invite {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 8px 14px; background: var(--accent, #0F6E56); color: #fff;
      border-radius: 8px; text-decoration: none; font-size: 13px; font-weight: 500;
      transition: background 0.15s;
    }
    .btn-invite:hover { background: var(--accent-hover, #0b5643); }
    .btn-invite:focus-visible { outline: 2px solid var(--accent, #0F6E56); }
    .clients-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 12px;
      margin-bottom: 16px;
    }
    @media (min-width: 640px) {
      .clients-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (min-width: 1024px) {
      .clients-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    .client-card {
      display: flex; align-items: center; gap: 12px;
      background: var(--surface, #13151e); border: 1px solid var(--border, rgba(255,255,255,0.06));
      border-radius: 12px; padding: 14px 16px;
      text-decoration: none; color: inherit; transition: border-color 0.15s;
    }
    .client-card:hover { border-color: var(--border-hover, rgba(255,255,255,0.16)); }
    .client-card:focus-visible { outline: 2px solid var(--accent, #0F6E56); outline-offset: 2px; }
    .client-av {
      width: 40px; height: 40px; border-radius: 50%;
      background: var(--surface-2, #1f2430); display: flex; align-items: center; justify-content: center;
      font-weight: 600; font-size: 14px; color: var(--accent-vibrant, #10B981);
    }
    .client-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
    .client-name { font-size: 14px; font-weight: 500; color: var(--text, #fff); }
    .client-meta { font-size: var(--font-size-xs, 0.75rem); color: var(--text-subtle, #94a3b8); }
    .btn-routine {
      padding: 6px 12px; background: var(--surface-2, #1f2430); color: var(--text-muted, #cbd5e1);
      border-radius: 6px; font-size: var(--font-size-xs, 0.75rem); font-weight: 500;
      border: 1px solid var(--border, rgba(255,255,255,0.08));
    }
    .empty, .loading { text-align: center; padding: 48px 0; color: var(--text-subtle); }
  `]
})
export class CoachClientsComponent {
  router     = inject(Router);
  private auth      = inject(AuthService);
  private coachSvc  = inject(CoachService);

  clients = signal<Profile[]>([]);
  loading = signal(true);

  constructor() {
    effect(() => {
      const id = this.auth.profile()?.id;
      if (id) {
        this.coachSvc.getClients(id).then(clients => {
          this.clients.set(clients);
          this.loading.set(false);
        });
      }
    });
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase();
  }
}
