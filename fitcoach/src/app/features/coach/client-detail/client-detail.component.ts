import { Component, OnInit, inject, signal, computed } from '@angular/core';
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
import { supabase } from '../../../core/supabase.client';

type Tab = 'summary' | 'progress' | 'photos' | 'history' | 'identity';

export function computeClientInitials(name: string | null | undefined): string {
  if (!name || name === 'Cargando...') return '';
  return name.trim().split(/\s+/).filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

@Component({
  selector: 'app-client-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ClientSummaryComponent,
    ClientProgressComponent,
    ClientPhotosComponent,
    ClientHistoryComponent,
    ClientIdentityViewComponent
  ],
  template: `
    <div class="detail-screen">
      <!-- Topbar -->
      <header class="topbar">
        <button class="back-btn" routerLink="/coach/dashboard" aria-label="Volver al panel del entrenador">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        
        <div class="avatar" aria-hidden="true">{{ clientInitials() }}</div>
        
        <div class="client-info">
          <h2>{{ clientName() }}</h2>
          <div class="sub">
            <span>{{ activeRoutine() || 'Sin rutina asignada' }}</span>
            <span class="dot-sep" aria-hidden="true">•</span>
            <span class="badge" [class.active]="isActiveToday()">
              {{ isActiveToday() ? 'Activo hoy' : 'Sin actividad hoy' }}
            </span>
          </div>
        </div>
        
        <div class="actions">
          <button class="icon-btn chat-btn" (click)="goToChat()" aria-label="Abrir chat con el atleta">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </button>
        </div>
      </header>

      <!-- Tabs -->
      <nav class="tab-row" aria-label="Secciones del atleta">
        @for (tab of tabs; track tab.key) {
          <button
            class="tab"
            [class.active]="activeTab() === tab.key"
            (click)="setTab(tab.key)">
            {{ tab.label }}
          </button>
        }
      </nav>

      <!-- Content -->
      <div class="tab-content" [class.loading]="loading()">
        @if (loading()) {
          <div class="loader-wrap">
            <div class="loader"></div>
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
    .detail-screen { min-height: 100vh; background: var(--bg); color: var(--text); padding-bottom: 40px; }

    /* Topbar */
    .topbar { display: flex; align-items: center; padding: 16px; gap: 12px; position: sticky; top: 0; background: var(--glass-surface); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); z-index: 10; border-bottom: 1px solid var(--border); }
    .back-btn { background: none; border: none; color: var(--text-muted); cursor: pointer; padding: 8px; min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-sm); }
    .avatar { width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(135deg, var(--accent), #158062); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px; color: white; }
    .client-info { flex: 1; }
    .client-info h2 { margin: 0; font-size: 18px; font-weight: 700; letter-spacing: -0.3px; color: var(--text); }
    .sub { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); margin-top: 2px; }
    .dot-sep { opacity: 0.5; }
    .badge { padding: 2px 8px; border-radius: 6px; background: var(--surface-2); color: var(--text-muted); font-weight: 600; font-size: var(--font-size-xs, 0.75rem); text-transform: uppercase; border: 1px solid var(--border); }
    .badge.active { background: var(--accent-subtle); color: var(--accent-text); border-color: rgba(16, 185, 129, 0.3); }

    .actions { display: flex; gap: 8px; }
    .icon-btn { background: var(--surface-2); border: 1px solid var(--border); color: var(--text); min-width: 44px; min-height: 44px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; }
    .chat-btn:hover { background: var(--accent-subtle); color: var(--accent-text); }

    /* Tabs */
    .tab-row { display: flex; padding: 4px 16px; border-bottom: 1px solid var(--border); overflow-x: auto; scrollbar-width: none; }
    .tab-row::-webkit-scrollbar { display: none; }
    .tab { background: none; border: none; color: var(--text-muted); min-height: 44px; padding: 12px 16px; font-size: 14px; font-weight: 600; cursor: pointer; position: relative; white-space: nowrap; transition: 0.2s; }
    .tab.active { color: var(--accent-text); }
    .tab.active::after { content: ''; position: absolute; bottom: 0; left: 16px; right: 16px; height: 3px; background: var(--accent); border-radius: 3px 3px 0 0; }

    /* Content */
    .tab-content { min-height: 300px; position: relative; }
    .tab-content.loading { opacity: 0.5; }
    
    .loader-wrap { position: absolute; top: 100px; left: 0; right: 0; display: flex; justify-content: center; }
    .loader { width: 30px; height: 30px; border: 3px solid rgba(255,255,255,0.1); border-top-color: var(--accent-vibrant); border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .placeholder-view { padding: 80px 40px; text-align: center; color: var(--text-muted); display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .placeholder-view p { font-size: 14px; font-weight: 500; }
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
    { key: 'progress', label: 'Progreso' },
    { key: 'photos', label: 'Fotos' },
    { key: 'history', label: 'Historial' },
    { key: 'identity', label: 'Identidad' },
  ];

  clientInitials = computed(() => computeClientInitials(this.clientName()));

  ngOnInit() {
    // Usamos 'clientId' como está en coach.routes.ts actual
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
    const { data, error } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', id)
      .maybeSingle();
    
    if (data?.full_name) {
      this.clientName.set(data.full_name);
    } else {
      this.clientName.set('Atleta no encontrado');
    }

    // Consultar rutina activa (simplificado)
    const { data: routine } = await supabase
      .from('client_routines')
      .select('routines(name)')
      .eq('client_id', id)
      .eq('status', 'active')
      .maybeSingle();
    
    if (routine) {
      this.activeRoutine.set((routine as any).routines?.name);
    }

    // Consultar si ha entrenado hoy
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

  goToChat() {
    this.router.navigate(['/coach/inbox'], { queryParams: { client: this.clientId() } });
  }
}
