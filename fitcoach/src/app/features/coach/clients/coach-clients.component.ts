import {
  Component, inject, signal, computed, effect,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CoachService } from '../../../core/services/coach.service';
import { AuthService } from '../../../core/auth/auth.service';
import { Profile } from '../../../core/models/profile.model';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-coach-clients',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, RouterModule, FcIconComponent],
  template: `
    <div class="clients-page">
      <header class="page-header">
        <div class="header-copy">
          <h1 class="page-title">Mis clientes</h1>
          <p class="page-subtitle tabular-nums">
            {{ clients().length }} {{ clients().length === 1 ? 'atleta vinculado' : 'atletas vinculados' }}
          </p>
        </div>
        <a class="btn-invite" routerLink="/coach/invite-codes">
          <fc-icon name="plus" [size]="18" aria-hidden="true"></fc-icon>
          <span>Invitar cliente</span>
        </a>
      </header>

      <!-- Buscador con input >= 16px y botón limpiar >= 44px -->
      @if (!loading() && clients().length > 0) {
        <div class="search-bar" role="search">
          <span class="search-icon" aria-hidden="true">
            <fc-icon name="search" [size]="18"></fc-icon>
          </span>
          <input
            type="search"
            class="search-input"
            placeholder="Buscar atleta por nombre..."
            aria-label="Buscar atleta por nombre"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
          />
          @if (searchQuery().trim()) {
            <button
              type="button"
              class="search-clear-btn"
              aria-label="Limpiar búsqueda"
              (click)="searchQuery.set('')"
            >
              <fc-icon name="x" [size]="18" aria-hidden="true"></fc-icon>
            </button>
          }
        </div>
      }

      @if (loading()) {
        <div class="clients-grid" aria-busy="true" aria-label="Cargando clientes">
          @for (i of [1, 2, 3]; track i) {
            <div class="skeleton-client-card"></div>
          }
        </div>
      } @else if (clients().length === 0) {
        <div class="empty-state">
          <div class="empty-icon-wrap" aria-hidden="true">
            <fc-icon name="users" [size]="32"></fc-icon>
          </div>
          <h2>Aún no tienes clientes vinculados</h2>
          <p>Genera un código de invitación y compártelo con tus atletas para empezar a entrenar juntos.</p>
          <a class="btn-invite" routerLink="/coach/invite-codes">
            <fc-icon name="plus" [size]="18" aria-hidden="true"></fc-icon>
            <span>Invitar primer cliente</span>
          </a>
        </div>
      } @else if (filteredClients().length === 0) {
        <div class="empty-state">
          <div class="empty-icon-wrap" aria-hidden="true">
            <fc-icon name="search" [size]="28"></fc-icon>
          </div>
          <h2>Sin coincidencias</h2>
          <p>No encontramos ningún atleta que coincida con "{{ searchQuery() }}".</p>
          <button type="button" class="btn-secondary" (click)="searchQuery.set('')">
            Limpiar búsqueda
          </button>
        </div>
      } @else {
        <ul class="clients-grid" aria-label="Listado de atletas">
          @for (client of filteredClients(); track client.id) {
            <li class="client-card">
              <a
                class="client-primary-link"
                [routerLink]="['/coach/clients', client.id]"
              >
                <div class="client-av" aria-hidden="true">{{ initials(client.fullName) }}</div>
                <div class="client-info">
                  <span class="client-name">{{ client.fullName }}</span>
                  <span class="client-status-pill">Activo</span>
                </div>
                <fc-icon name="chevron-right" [size]="18" class="client-chevron" aria-hidden="true"></fc-icon>
              </a>
              <div class="client-actions">
                <a
                  class="client-action-btn"
                  [routerLink]="['/coach/clients', client.id]"
                >
                  <fc-icon name="trending-up" [size]="16" aria-hidden="true"></fc-icon>
                  <span>Ficha</span>
                </a>
                <a
                  class="client-action-btn"
                  routerLink="/coach/routine-builder"
                >
                  <fc-icon name="clipboard-list" [size]="16" aria-hidden="true"></fc-icon>
                  <span>Rutina</span>
                </a>
                <a
                  class="client-action-btn"
                  routerLink="/coach/inbox"
                  [queryParams]="{ client: client.id }"
                >
                  <fc-icon name="message-square" [size]="16" aria-hidden="true"></fc-icon>
                  <span>Chat</span>
                </a>
              </div>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: [`
    .clients-page {
      padding: var(--space-5) var(--space-4) calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + var(--space-6));
      background: var(--bg);
      min-height: 100dvh;
      min-height: 100svh;
      color: var(--text);
      max-width: 1120px;
      margin: 0 auto;
      width: 100%;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    @media (min-width: 768px) {
      .clients-page {
        padding: var(--space-6) var(--space-6) var(--space-12);
      }
    }

    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .header-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-0-5);
      min-width: 0;
    }

    .page-title {
      font-size: var(--font-size-fluid-2xl);
      font-weight: var(--font-weight-extrabold);
      color: var(--text);
      margin: 0;
      line-height: var(--line-height-tight);
      letter-spacing: -0.02em;
    }

    .page-subtitle {
      margin: 0;
      font-size: var(--font-size-sm);
      color: var(--text-subtle);
    }

    .btn-invite {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      min-height: var(--touch-target-min, 44px);
      padding: var(--space-2-5) var(--space-4);
      background: var(--accent);
      color: var(--accent-contrast);
      border-radius: var(--radius-md);
      text-decoration: none;
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-bold);
      box-shadow: var(--shadow-sm);
      white-space: nowrap;
      box-sizing: border-box;
    }

    @media (hover: hover) {
      .btn-invite:hover {
        background: var(--accent-hover);
      }
    }

    .btn-invite:focus-visible,
    .btn-secondary:focus-visible,
    .search-clear-btn:focus-visible,
    .client-primary-link:focus-visible,
    .client-action-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    /* ── Buscador ── */
    .search-bar {
      position: relative;
      display: flex;
      align-items: center;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      min-height: var(--input-min-height, 48px);
      padding: 0 var(--space-2) 0 var(--space-3);
      gap: var(--space-2);
      box-sizing: border-box;
    }

    .search-bar:focus-within {
      border-color: var(--border-focus);
      box-shadow: var(--focus-ring-shadow);
    }

    .search-icon {
      color: var(--text-subtle);
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
    }

    .search-input {
      flex: 1;
      min-width: 0;
      min-height: var(--touch-target-min, 44px);
      background: transparent;
      border: none;
      color: var(--text);
      font-family: inherit;
      font-size: var(--input-font-size, 1rem);
      outline: none;
    }

    .search-input::placeholder {
      color: var(--text-subtle);
    }

    .search-clear-btn {
      width: var(--touch-target-min, 44px);
      height: var(--touch-target-min, 44px);
      min-width: var(--touch-target-min, 44px);
      min-height: var(--touch-target-min, 44px);
      border: none;
      background: transparent;
      color: var(--text-subtle);
      border-radius: var(--radius-sm);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    /* ── Grid de Tarjetas Táctiles (1 col móvil -> 2 tablet -> 3 desktop) ── */
    .clients-grid {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-3);
    }

    @media (min-width: 640px) {
      .clients-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--space-4);
      }
    }

    @media (min-width: 1120px) {
      .clients-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }

    .client-card {
      display: flex;
      flex-direction: column;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-sm);
      overflow: hidden;
    }

    .client-primary-link {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-4);
      text-decoration: none;
      color: var(--text);
      min-height: 68px;
      box-sizing: border-box;
    }

    @media (hover: hover) {
      .client-primary-link:hover {
        background: var(--surface-hover);
      }
    }

    .client-av {
      width: var(--touch-target-min, 44px);
      height: var(--touch-target-min, 44px);
      border-radius: var(--radius-md);
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: var(--font-weight-extrabold);
      font-size: var(--font-size-base);
      flex-shrink: 0;
    }

    .client-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-1);
    }

    .client-name {
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-bold);
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }

    .client-status-pill {
      display: inline-flex;
      align-items: center;
      padding: var(--space-0-5) var(--space-2);
      border-radius: var(--radius-full);
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
    }

    .client-chevron {
      color: var(--text-subtle);
      flex-shrink: 0;
    }

    .client-actions {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--touch-target-gap, 8px);
      padding: var(--space-2-5) var(--space-3) var(--space-3);
      border-top: 1px solid var(--border);
      background: var(--surface-2);
    }

    .client-action-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-1-5);
      min-height: var(--touch-target-min, 44px);
      padding: var(--space-2);
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      text-decoration: none;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      box-sizing: border-box;
    }

    @media (hover: hover) {
      .client-action-btn:hover {
        border-color: var(--accent-text);
        color: var(--accent-text);
      }
    }

    /* ── Estados vacío y skeleton ── */
    .empty-state {
      text-align: center;
      padding: var(--space-10) var(--space-4);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2-5);
    }

    .empty-icon-wrap {
      width: 56px;
      height: 56px;
      border-radius: var(--radius-lg);
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: var(--space-1);
    }

    .empty-state h2 {
      margin: 0;
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-bold);
      color: var(--text);
    }

    .empty-state p {
      margin: 0 0 var(--space-2);
      font-size: var(--font-size-sm);
      color: var(--text-subtle);
      max-width: 340px;
      line-height: var(--line-height-normal);
    }

    .btn-secondary {
      min-height: var(--touch-target-min, 44px);
      padding: var(--space-2-5) var(--space-4);
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      font-family: inherit;
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
    }

    .skeleton-client-card {
      height: 136px;
      border-radius: var(--radius-lg);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }
  `]
})
export class CoachClientsComponent {
  router = inject(Router);
  private auth = inject(AuthService);
  private coachSvc = inject(CoachService);

  clients = signal<Profile[]>([]);
  loading = signal(true);
  searchQuery = signal('');

  filteredClients = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.clients();
    return this.clients().filter(c => c.fullName.toLowerCase().includes(q));
  });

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
