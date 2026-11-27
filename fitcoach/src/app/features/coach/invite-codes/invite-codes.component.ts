import {
  Component, inject, signal, computed,
  ChangeDetectionStrategy, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/auth/auth.service';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

interface CodeRow {
  code:      string;
  usedBy:    string | null;
  expiresAt: Date;
}

type CodeStatus = 'available' | 'used' | 'expired';

@Component({
  selector: 'fc-invite-codes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcIconComponent],
  template: `
    <div class="codes-panel">
      <header class="codes-header">
        <div class="header-text">
          <h1 class="panel-title">Códigos de invitación</h1>
          <p class="panel-sub">Comparte el código con tu cliente por WhatsApp o SMS.</p>
        </div>
        <button type="button" class="btn-new-code" (click)="generateNew()" [disabled]="generating()">
          <fc-icon name="plus" [size]="18" aria-hidden="true"></fc-icon>
          <span>{{ generating() ? 'Generando...' : 'Nuevo código' }}</span>
        </button>
      </header>

      <div class="codes-stats tabular-nums" aria-label="Resumen de códigos">
        <span class="stat-chip available">{{ countBy('available') }} disponibles</span>
        <span class="stat-chip used">{{ countBy('used') }} usados</span>
        <span class="stat-chip expired">{{ countBy('expired') }} expirados</span>
      </div>

      <ul class="codes-list">
        @for (row of codes(); track row.code) {
          <li class="code-row" [class]="'code-row status-' + status(row)">
            <div class="code-main">
              <span class="code-badge">{{ row.code }}</span>
              <div class="code-meta">
                @switch (status(row)) {
                  @case ('used') { <span class="status-pill used">Utilizado</span> }
                  @case ('expired') {
                    <span class="status-pill expired">Expirado</span>
                    <span class="expires-label tabular-nums">el {{ row.expiresAt | date:'dd MMM' }}</span>
                  }
                  @default {
                    <span class="status-pill available">Disponible</span>
                    <span class="expires-label tabular-nums">Expira {{ row.expiresAt | date:'dd MMM' }}</span>
                  }
                }
              </div>
            </div>

            @if (status(row) === 'available') {
              <div class="code-actions">
                <button
                  type="button"
                  class="btn-copy"
                  [class.copied]="copied() === row.code"
                  (click)="copy(row.code)"
                  [attr.aria-label]="'Copiar código ' + row.code"
                >
                  <fc-icon [name]="copied() === row.code ? 'check' : 'clipboard-list'" [size]="16" aria-hidden="true"></fc-icon>
                  <span>{{ copied() === row.code ? 'Copiado' : 'Copiar' }}</span>
                </button>
                <button
                  type="button"
                  class="btn-share"
                  (click)="share(row.code)"
                  [attr.aria-label]="'Compartir código ' + row.code"
                >
                  <fc-icon name="send" [size]="16" aria-hidden="true"></fc-icon>
                  <span>Compartir</span>
                </button>
              </div>
            }
          </li>
        }
      </ul>

      @if (codes().length === 0) {
        <div class="codes-empty">Genera tu primer código para invitar a un cliente.</div>
      }

      <p class="sr-only" aria-live="polite" role="status">{{ liveMessage() }}</p>
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; }
    .codes-panel, .codes-panel * { box-sizing: border-box; }
    .codes-panel {
      max-width: 880px; margin: 0 auto; width: 100%;
      padding: var(--space-5) var(--space-3) calc(var(--nav-height-mobile) + var(--space-8) + env(safe-area-inset-bottom, 0px));
      display: flex; flex-direction: column; gap: var(--space-4);
      color: var(--text); font-family: var(--font-sans);
    }
    .codes-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); }
    .header-text { flex: 1 1 220px; min-width: 0; }
    .panel-title { margin: 0; font-size: var(--font-size-fluid-2xl); font-weight: var(--font-weight-extrabold); color: var(--text); line-height: var(--line-height-tight); }
    .panel-sub { margin: var(--space-1) 0 0; font-size: var(--font-size-sm); color: var(--text-subtle); }
    .btn-new-code {
      min-height: var(--input-min-height); padding: var(--space-2-5) var(--space-4);
      border-radius: var(--radius-md); border: none; background: var(--accent); color: var(--accent-contrast);
      font-family: inherit; font-size: var(--font-size-sm); font-weight: var(--font-weight-bold);
      display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); cursor: pointer;
    }
    .btn-new-code:disabled { background: var(--surface-2); color: var(--text-subtle); border: 1px solid var(--border); cursor: not-allowed; }
    .codes-stats { display: flex; flex-wrap: wrap; gap: var(--space-2); }
    .stat-chip { font-size: var(--font-size-xs); font-weight: var(--font-weight-bold); padding: var(--space-1) var(--space-2-5); border-radius: var(--radius-full); }
    .stat-chip.available, .status-pill.available { background: var(--badge-accent-bg); color: var(--badge-accent-text); }
    .stat-chip.used, .status-pill.used { background: var(--badge-info-bg); color: var(--badge-info-text); }
    .stat-chip.expired, .status-pill.expired { background: var(--badge-danger-bg); color: var(--badge-danger-text); }
    .codes-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--space-3); }
    .code-row {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3);
      padding: var(--space-4); background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
    }
    .code-row.status-available { border-left: 3px solid var(--accent-text); }
    .code-row.status-expired, .code-row.status-used { background: var(--bg-subtle); }
    .code-main { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); min-width: 0; flex: 1 1 200px; }
    .code-badge {
      font-family: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace; font-variant-numeric: tabular-nums;
      font-size: var(--font-size-lg); font-weight: var(--font-weight-extrabold); letter-spacing: 0.08em;
      color: var(--text); background: var(--surface-2); border: 1px solid var(--border);
      padding: var(--space-1-5) var(--space-3); border-radius: var(--radius-sm); overflow-wrap: anywhere;
    }
    .code-row.status-expired .code-badge, .code-row.status-used .code-badge { color: var(--text-muted); text-decoration: line-through; }
    .code-meta { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
    .status-pill { font-size: var(--font-size-xs); font-weight: var(--font-weight-bold); padding: var(--space-0-5) var(--space-2); border-radius: var(--radius-full); }
    .expires-label { font-size: var(--font-size-xs); color: var(--text-subtle); font-weight: var(--font-weight-semibold); }
    .code-actions { display: flex; flex-wrap: wrap; gap: var(--touch-target-gap); }
    .btn-copy, .btn-share {
      min-height: var(--touch-target-min); min-width: var(--touch-target-min); padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-md); font-family: inherit; font-size: var(--font-size-sm); font-weight: var(--font-weight-bold);
      display: inline-flex; align-items: center; justify-content: center; gap: var(--space-1-5); cursor: pointer;
    }
    .btn-copy { background: var(--badge-accent-bg); color: var(--badge-accent-text); border: 1px solid var(--accent-text); }
    .btn-copy.copied { background: var(--accent); color: var(--accent-contrast); border-color: var(--accent); }
    .btn-share { background: var(--surface-2); color: var(--text); border: 1px solid var(--border); }
    .codes-empty { text-align: center; padding: var(--space-8) var(--space-4); border: 1px dashed var(--border); border-radius: var(--radius-md); color: var(--text-subtle); }
    .btn-new-code:focus-visible, .btn-copy:focus-visible, .btn-share:focus-visible { outline: var(--focus-ring-width) solid var(--focus-ring-color); outline-offset: var(--focus-ring-offset); }
    @media (hover: hover) {
      .btn-new-code:hover:not(:disabled) { background: var(--accent-hover); }
      .btn-share:hover { background: var(--surface-hover); }
    }
    @media (max-width: 420px) { .code-actions { width: 100%; } .btn-copy, .btn-share { flex: 1; } }
    @media (min-width: 768px) { .codes-panel { padding: var(--space-6) var(--space-5) var(--space-10); } }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
  `]
})
export class InviteCodesComponent implements OnInit {
  private auth = inject(AuthService);

  codes       = signal<CodeRow[]>([]);
  generating  = signal(false);
  copied      = signal('');
  liveMessage = signal('');

  private now = computed(() => Date.now());

  async ngOnInit(): Promise<void> {
    this.codes.set(await this.auth.getMyInviteCodes());
  }

  status(row: CodeRow): CodeStatus {
    if (row.usedBy) return 'used';
    if (row.expiresAt.getTime() < this.now()) return 'expired';
    return 'available';
  }

  countBy(s: CodeStatus): number {
    return this.codes().filter(r => this.status(r) === s).length;
  }

  async generateNew(): Promise<void> {
    const profile = this.auth.profile();
    if (!profile) return;
    this.generating.set(true);
    try {
      await this.auth.generateInviteCode(profile.id, profile.fullName);
      this.codes.set(await this.auth.getMyInviteCodes());
      this.liveMessage.set('Nuevo código generado');
    } finally {
      this.generating.set(false);
    }
  }

  copy(code: string): void {
    navigator.clipboard?.writeText(code);
    this.copied.set(code);
    this.liveMessage.set(`Código ${code} copiado al portapapeles`);
    setTimeout(() => this.copied.set(''), 2000);
  }

  share(code: string): void {
    const text = `Hola! Usa este código para unirte a mi app de entrenamiento: ${code}`;
    if (navigator.share) {
      navigator.share({ text });
    } else {
      this.copy(code);
    }
  }
}
