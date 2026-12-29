// src/app/features/coach/client-detail/components/client-identity-view/client-identity-view.component.ts

import { Component, Input, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RankService, AthleteRank } from '../../../../../core/services/rank.service';
import { ToastService } from '../../../../../shared/services/toast/toast.service';
import { supabase } from '../../../../../core/supabase.client';
import { ProfileBannerComponent } from '../../../../client/profile/profile-banner/profile-banner.component';

interface ClientCosmeticProfileRow {
  equipped_frame?: string | null;
  banner_color?: string | null;
  banner_pattern?: string | null;
  unlocked_frames?: string[] | null;
  equipped_color?: string | null;
  equipped_texture?: string | null;
  equipped_banner?: string | null;
  equipped_title?: string | null;
  goal?: string | null;
}

@Component({
  selector: 'app-client-identity-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ProfileBannerComponent],
  template: `
    <div class="civ-container">
      <!-- Banner idéntico al que ve el atleta (color, textura, banner, marco y título) -->
      <div class="civ-banner-wrap">
        <app-profile-banner
          size="lg"
          [name]="clientName"
          [initials]="initials()"
          [rankName]="fullRank()?.rank?.name ?? 'Recluta'"
          [rankEmoji]="fullRank()?.rank?.symbol ?? '★'"
          [divLabel]="fullRank()?.divLabel ?? ''"
          [xpTotal]="athleteRank()?.xpTotal ?? 0"
          [bannerColor]="bannerColor()"
          [bannerPattern]="bannerTexture()"
          [bannerPreset]="bannerPreset()"
          [equippedFrame]="equippedFrame()"
          [equippedTitle]="equippedTitle()"
        />
      </div>

      <!-- Insights & Motivation -->
      <div class="civ-grid">
        <div class="civ-card civ-stats">
          <h3 class="civ-card-title font-display">Estadísticas de Identidad</h3>
          <div class="civ-stats-row">
            <div class="civ-stat">
              <span class="civ-stat-val font-display tabular-nums">{{ athleteRank()?.daysXp || 0 }}</span>
              <span class="civ-stat-lbl">XP por Sesiones</span>
            </div>
            <div class="civ-stat">
              <span class="civ-stat-val font-display tabular-nums">{{ athleteRank()?.setsXp || 0 }}</span>
              <span class="civ-stat-lbl">XP por Series</span>
            </div>
          </div>
        </div>

        <div class="civ-card civ-next">
          <h3 class="civ-card-title font-display">Próximo Hito del Cliente</h3>
          <div class="civ-next-content">
            <div class="civ-next-info">
              <span class="civ-next-emoji font-display">{{ fullRank()?.rank?.symbol ?? '★' }}</span>
              <div>
                <p class="civ-next-name font-display">{{ fullRank()?.nextLabel ?? 'Leyenda alcanzada' }}</p>
                <p class="civ-next-rem tabular-nums">
                  @if (fullRank()?.nextLabel) {
                    Faltan {{ xpToNextGoal() | number }} XP
                  } @else {
                    Rango máximo alcanzado
                  }
                </p>
              </div>
            </div>
            <div
              class="civ-progress-bar"
              role="progressbar"
              [attr.aria-valuenow]="goalProgress()"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-label="Progreso hacia el próximo hito del cliente"
            >
              <div class="civ-progress-fill" [style.width.%]="goalProgress()"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sugerencia Proactiva -->
      <div class="civ-suggestion">
        <div class="civ-sug-icon" aria-hidden="true">💡</div>
        <div class="civ-sug-text">
          @if (fullRank()?.nextLabel; as nextGoal) {
            <p>
              <strong>Sugerencia Proactiva:</strong> {{ clientName }} está a solo
              <span class="tabular-nums">{{ xpToNextGoal() | number }}</span> XP de
              <strong>{{ nextGoal }}</strong>. Un mensaje motivador hoy podría asegurar su próximo entrenamiento.
            </p>
          } @else {
            <p>
              <strong>Sugerencia Proactiva:</strong> {{ clientName }} ha alcanzado el rango máximo
              <strong>Leyenda</strong>. Reconoce su constancia con un marco especial.
            </p>
          }
        </div>
      </div>

      <div class="civ-actions">
        <button type="button" class="civ-btn-push" (click)="sendMotivation()">
          🚀 Enviar Push de Motivación
        </button>
      </div>

      <!-- SECCIÓN DE REGALOS -->
      <div class="civ-card civ-gifting">
        <h3 class="civ-card-title font-display">🎁 Otorgar Recompensa Especial</h3>
        <p class="civ-gifting-desc">Reconoce el esfuerzo extraordinario otorgando un marco que no se puede conseguir con XP.</p>

        <div class="civ-gift-list">
          @for (gift of grantableFrames(); track gift.id) {
            <div class="civ-gift-item" [class.already-has]="hasFrame(gift.id)">
              <div class="civ-gift-icon">{{ gift.emoji }}</div>
              <div class="civ-gift-info">
                <p class="civ-gift-name">{{ gift.name }}</p>
                <p class="civ-gift-req">{{ gift.description }}</p>
              </div>
              <button
                type="button"
                class="civ-btn-gift"
                [disabled]="hasFrame(gift.id)"
                (click)="grantFrame(gift.id, gift.name)">
                {{ hasFrame(gift.id) ? 'Ya otorgado' : 'Otorgar →' }}
              </button>
            </div>
          }
        </div>
      </div>

      <div class="civ-history">
        <button type="button" class="civ-btn-outline" (click)="viewActivity()">
          📅 Ver historial completo de actividad
        </button>
      </div>
    </div>
  `,
  styles: [`
    .civ-container { padding: 0; }

    .civ-banner-wrap {
      padding: 16px 16px 0;
      margin-bottom: 20px;
    }

    .civ-grid {
      display: grid; grid-template-columns: 1fr 1fr;
      gap: 16px; padding: 0 16px; margin-bottom: 20px;
    }
    @media (max-width: 600px) { .civ-grid { grid-template-columns: 1fr; } }

    .civ-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px; padding: 18px;
    }
    .civ-card-title { font-size: 0.85rem; color: var(--text-subtle); margin: 0 0 14px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }

    .civ-stats-row { display: flex; justify-content: space-between; gap: 12px; }
    .civ-stat { display: flex; flex-direction: column; gap: 4px; }
    .civ-stat-val { font-size: 1.4rem; font-weight: 700; color: var(--text); }
    .civ-stat-lbl { font-size: 0.75rem; color: var(--text-subtle); font-weight: 600; }

    .civ-next-info { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    .civ-next-emoji { font-size: 1.6rem; color: var(--accent-text); }
    .civ-next-name { font-size: 1rem; font-weight: 700; color: var(--text); margin: 0; }
    .civ-next-rem { font-size: 0.8rem; color: var(--accent-text); margin: 0; font-weight: 600; }

    .civ-progress-bar { height: 8px; background: var(--bg); border: 1px solid var(--border-subtle); border-radius: 9999px; overflow: hidden; }
    .civ-progress-fill { height: 100%; background: var(--progress-gradient, linear-gradient(90deg, #10B981, #22D3EE)); border-radius: inherit; }

    .civ-suggestion {
      margin: 0 16px 20px; padding: 16px;
      background: var(--badge-info-bg);
      border-radius: 18px; display: flex; gap: 12px;
      border: 1px solid var(--border);
    }
    .civ-sug-icon { font-size: 1.4rem; }
    .civ-sug-text p { margin: 0; font-size: 0.88rem; color: var(--text); line-height: 1.5; }

    .civ-actions { display: flex; flex-direction: column; gap: var(--space-3); padding: 0 var(--space-4); margin-bottom: 20px; }
    .civ-btn-push {
      min-height: var(--input-min-height, 48px);
      padding: var(--space-3) var(--space-5); border-radius: var(--radius-md); border: none;
      background: var(--accent); color: var(--accent-contrast); font-family: inherit;
      font-size: var(--font-size-md); font-weight: var(--font-weight-bold);
      cursor: pointer;
    }

    .civ-gifting { margin: 0 16px 20px; }
    .civ-gifting-desc { margin: 0 0 14px; font-size: 0.84rem; color: var(--text-muted); }
    .civ-gift-list { display: flex; flex-direction: column; gap: 10px; }
    .civ-gift-item {
      display: flex; align-items: center; gap: 12px;
      padding: 10px 12px; border-radius: 14px;
      background: var(--bg); border: 1px solid var(--border-subtle);
    }
    .civ-gift-icon { font-size: 1.4rem; }
    .civ-gift-info { flex: 1; min-width: 0; }
    .civ-gift-name { margin: 0; font-size: 0.9rem; font-weight: 700; color: var(--text); }
    .civ-gift-req { margin: 2px 0 0; font-size: 0.76rem; color: var(--text-subtle); }

    .civ-btn-outline {
      min-height: var(--touch-target-min, 44px);
      padding: var(--space-3); border-radius: var(--radius-md); border: 1px solid var(--border);
      background: var(--surface-2); color: var(--text); font-family: inherit;
      font-size: var(--font-size-base); font-weight: var(--font-weight-semibold);
      cursor: pointer; width: 100%;
    }
    .civ-btn-gift {
      min-height: var(--touch-target-min, 44px);
      padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); border: none;
      background: var(--accent); color: var(--accent-contrast); font-family: inherit;
      font-size: var(--font-size-xs); font-weight: var(--font-weight-bold);
      cursor: pointer; white-space: nowrap;
    }
    .civ-btn-gift:disabled { background: var(--surface-2); color: var(--text-subtle); border: 1px solid var(--border); cursor: not-allowed; }
    .civ-btn-push:focus-visible, .civ-btn-outline:focus-visible, .civ-btn-gift:focus-visible { outline: var(--focus-ring-width) solid var(--focus-ring-color); outline-offset: var(--focus-ring-offset); }

    .civ-history { padding: 0 16px 24px; }
  `]
})
export class ClientIdentityViewComponent implements OnInit {
  @Input({ required: true }) clientId!: string;
  @Input({ required: true }) clientName!: string;

  private readonly rankSvc = inject(RankService);
  private readonly toast = inject(ToastService);

  readonly athleteRank = signal<AthleteRank | null>(null);
  readonly fullRank = computed(() => {
    const ar = this.athleteRank();
    return ar ? this.rankSvc.calcFullRank(ar.xpTotal) : null;
  });

  readonly bannerColor = signal<string>('color_gris_acero');
  readonly bannerTexture = signal<string | null>(null);
  readonly bannerPreset = signal<string | null>(null);
  readonly equippedFrame = signal<string>('none');
  readonly equippedTitle = signal<string | null>(null);
  readonly unlockedFrames = signal<string[]>([]);

  readonly grantableFrames = signal([
    { id: 'fav_coach', name: 'Favorito del Coach', emoji: '⭐', description: 'Reconocimiento manual por esfuerzo' },
    { id: 'mvp_month', name: 'MVP del Mes', emoji: '🏆', description: 'Otorgado al mejor atleta del mes' },
    { id: 'fire_soul', name: 'Alma de Fuego', emoji: '🔥', description: 'Por constancia inquebrantable' },
  ]);

  readonly initials = computed(() => {
    const parts = (this.clientName || 'Atleta').split(' ').filter(Boolean);
    return parts.map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'AT';
  });

  readonly xpToNextGoal = computed(() => this.fullRank()?.xpToNext ?? 0);
  readonly goalProgress = computed(() => this.fullRank()?.pct ?? 0);

  hasFrame(id: string): boolean {
    return this.unlockedFrames().includes(id);
  }

  async ngOnInit() {
    await this.loadClientIdentity();
  }

  async loadClientIdentity(): Promise<void> {
    const rank = await this.rankSvc.getAthleteRank(this.clientId);
    this.athleteRank.set(rank);

    // Leer columnas nuevas de sprint17a + legacy; si sprint17a no está aplicada (42703), degradar limpiamente
    let profileRow: ClientCosmeticProfileRow | null = null;
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'equipped_frame, banner_color, banner_pattern, unlocked_frames, equipped_color, equipped_texture, equipped_banner, equipped_title'
      )
      .eq('id', this.clientId)
      .maybeSingle();

    if (!error && data) {
      profileRow = data as ClientCosmeticProfileRow;
    } else if (error && (String(error.code) === '42703' || String(error.message).toLowerCase().includes('does not exist'))) {
      const { data: legacyData } = await supabase
        .from('profiles')
        .select('equipped_frame, banner_color, banner_pattern, unlocked_frames')
        .eq('id', this.clientId)
        .maybeSingle();
      profileRow = (legacyData as ClientCosmeticProfileRow) ?? null;
    }

    if (profileRow) {
      this.applyProfileCosmetics(profileRow);
    }
  }

  /**
   * Resuelve exactamente la misma combinación visual que ve el atleta en Perfil/Editor.
   */
  applyProfileCosmetics(row: ClientCosmeticProfileRow): void {
    const preset =
      row.equipped_banner && row.equipped_banner !== 'none'
        ? row.equipped_banner
        : row.banner_color && row.banner_color.startsWith('banner_')
          ? row.banner_color
          : null;

    const color =
      row.equipped_color && row.equipped_color !== 'color_gris_acero'
        ? row.equipped_color
        : row.banner_color && !preset
          ? row.banner_color
          : row.equipped_color || 'color_gris_acero';

    const texture =
      row.equipped_texture && row.equipped_texture !== 'none'
        ? row.equipped_texture
        : row.banner_pattern && row.banner_pattern !== 'p0' && row.banner_pattern !== 'none'
          ? row.banner_pattern
          : null;

    this.bannerPreset.set(preset);
    this.bannerColor.set(color);
    this.bannerTexture.set(texture);
    this.equippedFrame.set(row.equipped_frame || 'none');
    this.equippedTitle.set(row.equipped_title && row.equipped_title !== 'none' ? row.equipped_title : null);
    this.unlockedFrames.set(Array.isArray(row.unlocked_frames) ? row.unlocked_frames : []);
  }

  async grantFrame(frameId: string, frameName: string) {
    const current = this.unlockedFrames();
    if (current.includes(frameId)) return;

    const { data, error } = await supabase.rpc('grant_client_frame', {
      p_client_id: this.clientId,
      p_frame_id: frameId,
    });

    if (!error) {
      this.unlockedFrames.set(Array.isArray(data) ? data : [...current, frameId]);
      this.toast.success('¡Premio otorgado!', `${this.clientName} ha recibido el marco "${frameName}".`);
    } else {
      console.error('[ClientIdentityView] Error otorgando marco:', error.message);
      this.toast.error('Error', 'No se pudo otorgar el premio en este momento.');
    }
  }

  sendMotivation() {
    this.toast.success('¡Motivación enviada!', `${this.clientName} recibirá un push con tu apoyo.`);
  }

  viewActivity() {
    console.log('Viendo actividad...');
  }
}
