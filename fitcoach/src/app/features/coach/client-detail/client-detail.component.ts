import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CoachClientService } from './coach-client.service';
import { ClientKPIs, WeekDay, ExerciseProgress } from './client-detail.types';
import { WeightEntry } from '../../../shared/components/weight-chart/weight-chart.component';
import { ClientSummaryComponent } from './components/client-summary/client-summary.component';
import { ClientProgressComponent } from './components/client-progress/client-progress.component';
import { ClientPhotosComponent } from './components/client-photos/client-photos.component';
import { ClientHistoryComponent } from './components/client-history/client-history.component';
import { ClientIdentityViewComponent } from './components/client-identity-view/client-identity-view.component';
import { ClientRoutineOverridesComponent } from './components/client-routine-overrides/client-routine-overrides.component';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';
import { supabase } from '../../../core/supabase.client';

type Tab = 'summary' | 'routine' | 'progress' | 'photos' | 'history' | 'identity';

export function computeClientInitials(name: string | null | undefined): string {
  if (!name || name === 'Cargando...') return '';
  return name.trim().split(/\s+/).filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

@Component({
  selector: 'app-client-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterLink,
    FcIconComponent,
    ClientSummaryComponent,
    ClientProgressComponent,
    ClientPhotosComponent,
    ClientHistoryComponent,
    ClientIdentityViewComponent,
    ClientRoutineOverridesComponent
  ],
  template: `
    <div class="detail-screen">
      <!-- Topbar -->
      <header class="topbar">
        <a class="back-btn" routerLink="/coach/clients" aria-label="Volver a mis clientes">
          <fc-icon name="arrow-left" [size]="20" aria-hidden="true"></fc-icon>
        </a>

        <div class="avatar" aria-hidden="true">{{ clientInitials() }}</div>

        <div class="client-info">
          <h1 class="client-title">{{ clientName() }}</h1>
          <div class="sub">
            <span class="routine-label">{{ activeRoutine() || 'Sin rutina asignada' }}</span>
            <span class="badge" [class.active]="isActiveToday()">
              {{ isActiveToday() ? 'Activo hoy' : 'Sin actividad hoy' }}
            </span>
          </div>
        </div>

        <div class="actions">
          <a
            class="icon-btn"
            routerLink="/coach/routine-builder"
            aria-label="Asignar o editar rutina"
          >
            <fc-icon name="clipboard-list" [size]="18" aria-hidden="true"></fc-icon>
          </a>
          <button
            type="button"
            class="icon-btn chat-btn"
            (click)="goToChat()"
            aria-label="Abrir chat con el atleta"
          >
            <fc-icon name="message-square" [size]="18" aria-hidden="true"></fc-icon>
          </button>
        </div>
      </header>

      <!-- Tabs accesibles (tablist / aria-selected / flechas) -->
      <div
        class="tab-row"
        role="tablist"
        aria-label="Secciones del atleta"
      >
        @for (tab of tabs; track tab.key) {
          <button
            type="button"
            role="tab"
            class="tab"
            [id]="'tab-' + tab.key"
            [attr.aria-selected]="activeTab() === tab.key"
            [attr.aria-controls]="'panel-' + tab.key"
            [tabindex]="activeTab() === tab.key ? 0 : -1"
            [class.active]="activeTab() === tab.key"
            (click)="setTab(tab.key)"
            (keydown)="onTabKeydown($event)"
          >
            {{ tab.label }}
          </button>
        }
      </div>

      <!-- Content -->
      <div
        class="tab-content"
        role="tabpanel"
        [id]="'panel-' + activeTab()"
        [attr.aria-labelledby]="'tab-' + activeTab()"
      >
        @if (loading()) {
          <div class="detail-skeleton" aria-busy="true" aria-label="Cargando ficha del atleta">
            <div class="skeleton-kpi-grid">
              @for (i of [1, 2, 3, 4]; track i) {
                <div class="skeleton-kpi"></div>
              }
            </div>
            <div class="skeleton-panel"></div>
          </div>
        } @else {
          @switch (activeTab()) {
            @case ('summary') {
              <app-client-summary
                [kpis]="kpis()"
                [weekDays]="weekDays()"
                [exerciseProgress]="exerciseProgress()"
                [weightHistory]="weightHistory()"
                [loading]="loading()"
                [clientId]="clientId()" />
            }
            @case ('routine') {
              <app-client-routine-overrides [clientId]="clientId()" />
            }
            @case ('progress') {
              <app-client-progress [clientId]="clientId()" />
            }
            @case ('photos') {
              <app-client-photos [clientId]="clientId()" />
            }
            @case ('history') {
              <app-client-history [clientId]="clientId()" />
            }
            @case ('identity') {
              <app-client-identity-view [clientId]="clientId()" [clientName]="clientName()" />
            }
          }
        }
      </div>
    </div>
  `,
  styles: [`
    .detail-screen {
      min-height: 100dvh;
      min-height: 100svh;
      background: var(--bg);
      color: var(--text);
      max-width: 1120px;
      margin: 0 auto;
      width: 100%;
      box-sizing: border-box;
      padding-bottom: calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + var(--space-6));
    }

    @media (min-width: 768px) {
      .detail-screen {
        padding-bottom: var(--space-12);
      }
    }

    /* ── Topbar sin solapes desde 320px ── */
    .topbar {
      display: flex;
      align-items: center;
      padding: var(--space-3) var(--space-4);
      gap: var(--space-2-5);
      position: sticky;
      top: 0;
      background: var(--bg);
      z-index: 10;
      border-bottom: 1px solid var(--border);
      box-sizing: border-box;
    }

    .back-btn {
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
      cursor: pointer;
      width: var(--touch-target-min, 44px);
      height: var(--touch-target-min, 44px);
      min-width: var(--touch-target-min, 44px);
      min-height: var(--touch-target-min, 44px);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: var(--radius-md);
      text-decoration: none;
      flex-shrink: 0;
      box-sizing: border-box;
    }

    .avatar {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-md);
      background: var(--accent);
      color: var(--accent-contrast);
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
      gap: var(--space-1);
    }

    .client-title {
      margin: 0;
      font-size: var(--font-size-fluid-xl);
      font-weight: var(--font-weight-extrabold);
      letter-spacing: -0.02em;
      color: var(--text);
      line-height: var(--line-height-tight);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sub {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-1-5);
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      min-width: 0;
    }

    .routine-label {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }

    .badge {
      padding: var(--space-0-5) var(--space-2);
      border-radius: var(--radius-full);
      background: var(--surface-2);
      color: var(--text-subtle);
      font-weight: var(--font-weight-bold);
      font-size: var(--font-size-xs);
      text-transform: uppercase;
      border: 1px solid var(--border);
      white-space: nowrap;
    }

    .badge.active {
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      border-color: var(--badge-accent-text);
    }

    .actions {
      display: flex;
      align-items: center;
      gap: var(--touch-target-gap, 8px);
      flex-shrink: 0;
    }

    .icon-btn {
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
      width: var(--touch-target-min, 44px);
      height: var(--touch-target-min, 44px);
      min-width: var(--touch-target-min, 44px);
      min-height: var(--touch-target-min, 44px);
      border-radius: var(--radius-md);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      text-decoration: none;
      flex-shrink: 0;
      box-sizing: border-box;
    }

    @media (hover: hover) {
      .back-btn:hover,
      .icon-btn:hover {
        border-color: var(--accent-text);
        color: var(--accent-text);
      }
    }

    .back-btn:focus-visible,
    .icon-btn:focus-visible,
    .tab:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    @media (max-width: 390px) {
      .topbar {
        padding: var(--space-2-5) var(--space-3);
        gap: var(--space-2);
      }
      .avatar {
        display: none;
      }
    }

    /* ── Tabs accesibles ── */
    .tab-row {
      display: flex;
      gap: var(--space-1);
      padding: var(--space-1) var(--space-4) 0;
      border-bottom: 1px solid var(--border);
      overflow-x: auto;
      scrollbar-width: none;
      background: var(--bg);
    }

    .tab-row::-webkit-scrollbar {
      display: none;
    }

    .tab {
      background: transparent;
      border: none;
      color: var(--text-subtle);
      min-height: var(--touch-target-min, 44px);
      padding: var(--space-2-5) var(--space-3);
      font-family: inherit;
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
      position: relative;
      white-space: nowrap;
      flex-shrink: 0;
    }

    @media (hover: hover) {
      .tab:hover {
        color: var(--text);
      }
    }

    .tab.active {
      color: var(--accent-text);
      font-weight: var(--font-weight-bold);
    }

    .tab.active::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: var(--space-2);
      right: var(--space-2);
      height: 3px;
      background: var(--accent-text);
      border-radius: var(--radius-full) var(--radius-full) 0 0;
    }

    /* ── Contenido y Skeletons ── */
    .tab-content {
      min-height: 300px;
      position: relative;
    }

    .detail-skeleton {
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .skeleton-kpi-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-3);
    }

    @media (min-width: 1024px) {
      .skeleton-kpi-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }

    .skeleton-kpi {
      height: 112px;
      border-radius: var(--radius-lg);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }

    .skeleton-panel {
      height: 240px;
      border-radius: var(--radius-lg);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }
  `]
})
export class ClientDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private coachClient = inject(CoachClientService);

  clientId = signal<string>('');
  clientName = signal<string>('Cargando...');
  activeRoutine = signal<string | null>(null);
  isActiveToday = signal<boolean>(false);
  activeTab = signal<Tab>('summary');
  loading = signal(true);

  kpis = signal<ClientKPIs | null>(null);
  weekDays = signal<WeekDay[]>([]);
  exerciseProgress = signal<ExerciseProgress[]>([]);
  weightHistory = signal<WeightEntry[]>([]);

  tabs: { key: Tab; label: string }[] = [
    { key: 'summary', label: 'Resumen' },
    { key: 'routine', label: 'Rutina' },
    { key: 'progress', label: 'Progreso' },
    { key: 'photos', label: 'Fotos' },
    { key: 'history', label: 'Historial' },
    { key: 'identity', label: 'Identidad' },
  ];

  clientInitials = computed(() => computeClientInitials(this.clientName()));

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('clientId') || this.route.snapshot.paramMap.get('id') || '';
    if (!id) {
      this.router.navigate(['/coach/dashboard']);
      return;
    }
    this.clientId.set(id);
    this.loadClientInfo(id);
    this.loadData(id);
  }

  async loadClientInfo(id: string) {
    const { data } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', id)
      .maybeSingle();

    if (data?.full_name) {
      this.clientName.set(data.full_name);
    } else {
      this.clientName.set('Atleta no encontrado');
    }

    const { data: routine } = await supabase
      .from('client_routines')
      .select('routines(name)')
      .eq('client_id', id)
      .eq('status', 'active')
      .maybeSingle();

    if (routine) {
      this.activeRoutine.set((routine as any).routines?.name);
    }

    const today = new Date().toISOString().split('T')[0];
    const { data: todayDone } = await supabase
      .from('completed_days')
      .select('id')
      .eq('user_id', id)
      .gte('completed_at', today)
      .maybeSingle();

    this.isActiveToday.set(!!todayDone);
  }

  loadData(clientId: string) {
    this.loading.set(true);

    forkJoin([
      this.coachClient.getClientKPIs(clientId),
      this.coachClient.getCurrentWeekDays(clientId),
      this.coachClient.getExerciseProgress(clientId),
      this.coachClient.getWeightHistory(clientId),
    ]).subscribe(([kpis, days, progress, weights]) => {
      this.kpis.set(kpis);
      this.weekDays.set(days);
      this.exerciseProgress.set(progress);
      this.weightHistory.set(weights);
      this.loading.set(false);
    });
  }

  setTab(tab: Tab) {
    this.activeTab.set(tab);
  }

  onTabKeydown(event: KeyboardEvent) {
    const idx = this.tabs.findIndex(t => t.key === this.activeTab());
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = this.tabs[(idx + 1) % this.tabs.length];
      this.setTab(next.key);
      document.getElementById('tab-' + next.key)?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = this.tabs[(idx - 1 + this.tabs.length) % this.tabs.length];
      this.setTab(prev.key);
      document.getElementById('tab-' + prev.key)?.focus();
    }
  }

  goToChat() {
    this.router.navigate(['/coach/inbox'], { queryParams: { client: this.clientId() } });
  }
}
