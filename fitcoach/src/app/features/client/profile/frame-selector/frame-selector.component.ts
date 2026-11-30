import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProfileService } from '../profile.service';
import { RankService } from '../../../../core/services/rank.service';
import { ToastService } from '../../../../shared/services/toast/toast.service';
import { ProfileBannerComponent } from '../profile-banner/profile-banner.component';
import {
  FRAME_CATALOG, Frame, RARITY_LABELS,
  isFrameUnlocked
} from '../frame-catalog';
import { FrameCelebrationService } from '../../../../core/services/frame-celebration.service';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'app-frame-selector',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, ProfileBannerComponent, FcIconComponent],
  template: `
    <div class="frame-selector">
      <!-- Header -->
      <header class="selector-header">
        <button type="button" class="back-btn" (click)="goBack()" aria-label="Volver al perfil">
          <fc-icon name="arrow-left" [size]="20" aria-hidden="true"></fc-icon>
        </button>
        <div class="header-title">
          <h1>Marcos de Avatar</h1>
          <p class="subtitle">Personaliza tu foto de perfil y destaca tu progreso</p>
        </div>
        <div class="user-xp-badge tabular-nums">
          <fc-icon name="zap" [size]="15" aria-hidden="true"></fc-icon>
          <span class="xp-value">{{ userXp() | number }} XP</span>
        </div>
      </header>

      <div class="selector-content">
        <!-- Vista previa interactiva en tiempo real -->
        <section class="banner-preview-card" aria-label="Vista previa en vivo">
          <span class="preview-badge-label">Vista previa del banner</span>
          <app-profile-banner
            [useCurrentUser]="true"
            [equippedFrame]="selectedFrame()?.id ?? currentFrame()"
            size="md"
          ></app-profile-banner>
        </section>

        <!-- Categories Tabs -->
        <div class="categories-tabs" role="tablist" aria-label="Categorías de marcos">
          @for (cat of categories; track cat.id; let i = $index) {
            <button
              type="button"
              role="tab"
              [id]="'frame-cat-' + cat.id"
              class="tab-btn"
              [class.active]="activeCategory() === cat.id"
              [attr.aria-selected]="activeCategory() === cat.id ? 'true' : 'false'"
              [attr.tabindex]="activeCategory() === cat.id ? 0 : -1"
              (click)="activeCategory.set(cat.id)"
              (keydown)="onCategoryKeydown($event, i)"
            >
              {{ cat.label }}
            </button>
          }
        </div>

        <!-- Grid of Frames -->
        <div class="frames-grid" role="region" aria-label="Catálogo de marcos">
          @for (frame of filteredFrames(); track frame.id) {
            <button
              type="button"
              class="frame-catalog-item frame-card"
              [class]="'frame-catalog-item frame-card rarity-' + frame.rarity"
              [class.equipped]="currentFrame() === frame.id"
              [class.locked]="!isUnlocked(frame)"
              [class.selected]="selectedFrame()?.id === frame.id"
              [attr.aria-pressed]="selectedFrame()?.id === frame.id ? 'true' : 'false'"
              (click)="selectFrame(frame)"
            >
              @if ($any(frame).isNewlyUnlocked) {
                <span class="frame-new-badge">NUEVO</span>
              }
              <div class="rarity-accent" [class]="'rarity-accent accent-' + frame.rarity" aria-hidden="true"></div>

              <!-- Preview circle -->
              <div class="frame-preview" aria-hidden="true">
                <div class="preview-border" [style.background]="frame.previewGradient"></div>
                <div class="preview-avatar">
                  @if (!isUnlocked(frame)) {
                    <fc-icon name="lock" [size]="16" class="lock-icon"></fc-icon>
                  } @else if (currentFrame() === frame.id) {
                    <fc-icon name="check" [size]="18" class="check-icon"></fc-icon>
                  }
                </div>
              </div>

              <!-- Frame Name -->
              <span class="frame-name">{{ frame.name }}</span>
              <span class="rarity-badge" [class]="'rarity-badge badge-' + frame.rarity">
                {{ getRarityLabel(frame.rarity) }}
              </span>

              <!-- Progress or unlock conditions inside card -->
              <div class="card-progress-section">
                @if (!isUnlocked(frame)) {
                  @if (frame.unlockXp) {
                    <div class="mini-progress-track" aria-hidden="true">
                      <div class="mini-progress-fill" [style.width.%]="getProgressPercent(frame)"></div>
                    </div>
                    <span class="progress-text tabular-nums">{{ userXp() }}/{{ frame.unlockXp }} XP</span>
                  } @else if (frame.unlockRank) {
                    <span class="progress-text">Rango: {{ frame.unlockRank }}</span>
                  }
                } @else if (currentFrame() === frame.id) {
                  <span class="unlocked-badge">Equipado</span>
                } @else {
                  <span class="unlocked-badge">Desbloqueado</span>
                }
              </div>
            </button>
          }
        </div>

        <!-- Detailed Info & Equip Section -->
        @if (selectedFrame(); as frame) {
          <section class="details-panel" aria-label="Detalle del marco seleccionado">
            <div class="details-content">
              <div class="avatar-preview-container frame-preview-container" aria-hidden="true">
                <div class="avatar-frame-wrapper frame-lg" [class]="'avatar-frame-wrapper frame-lg frame-' + frame.id">
                  @if (profileService.profile()?.avatar_url; as avatarUrl) {
                    <img [src]="avatarUrl" alt="" />
                  } @else {
                    <div class="avatar-placeholder">{{ initials() }}</div>
                  }
                </div>
              </div>

              <div class="details-text">
                <div class="details-title-row">
                  <h2>{{ frame.name }}</h2>
                  <span class="rarity-pill" [class]="'rarity-pill badge-' + frame.rarity">
                    {{ getRarityLabel(frame.rarity) }}
                  </span>
                </div>
                <p class="desc">{{ frame.description }}</p>
                @if (!isUnlocked(frame)) {
                  <div class="lock-requirement">
                    <span class="warning-label">
                      <fc-icon name="lock" [size]="14" aria-hidden="true"></fc-icon>
                      <span>Requiere:</span>
                    </span>
                    @if (frame.unlockXp) {
                      <span class="req-item tabular-nums">{{ frame.unlockXp }} XP (faltan {{ Math.max(0, frame.unlockXp - userXp()) }} XP)</span>
                    }
                    @if (frame.unlockRank) {
                      <span class="req-item">Rango {{ frame.unlockRank }}</span>
                    }
                  </div>
                } @else {
                  <div class="unlocked-requirement">
                    <fc-icon name="check-circle" [size]="15" aria-hidden="true"></fc-icon>
                    <span>Disponible para equipar</span>
                  </div>
                }
              </div>

              <button
                type="button"
                class="equip-btn"
                [disabled]="!isUnlocked(frame) || currentFrame() === frame.id || loading()"
                (click)="equipFrame(frame)"
              >
                @if (loading()) {
                  Actualizando...
                } @else if (currentFrame() === frame.id) {
                  Equipado
                } @else if (!isUnlocked(frame)) {
                  Bloqueado
                } @else {
                  Equipar marco
                }
              </button>
            </div>
          </section>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; }
    .frame-selector, .frame-selector * { box-sizing: border-box; }

    .frame-selector {
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
      min-height: 100svh;
      background: var(--bg);
      color: var(--text);
      padding-bottom: calc(var(--nav-height-mobile) + var(--space-8) + env(safe-area-inset-bottom, 0px));
      overflow-x: clip;
      font-family: var(--font-sans);
    }

    .selector-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-3);
      padding: max(var(--space-3), env(safe-area-inset-top, 0px)) var(--space-4) var(--space-3);
      background: var(--glass-surface);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      z-index: 20;
    }

    .back-btn {
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
      min-width: var(--touch-target-min);
      min-height: var(--touch-target-min);
      width: var(--touch-target-min);
      height: var(--touch-target-min);
      border-radius: var(--radius-md);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
    }

    .header-title { flex: 1 1 160px; min-width: 0; }
    .header-title h1 {
      font-size: var(--font-size-fluid-xl);
      font-weight: var(--font-weight-extrabold);
      color: var(--text);
      margin: 0;
      line-height: var(--line-height-tight);
      overflow-wrap: anywhere;
    }
    .subtitle {
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      margin: var(--space-0-5) 0 0;
    }

    .user-xp-badge {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1-5);
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      border: 1px solid var(--accent-text);
      padding: var(--space-1-5) var(--space-3);
      border-radius: var(--radius-full);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-extrabold);
      flex-shrink: 0;
    }

    .selector-content {
      width: 100%;
      max-width: 960px;
      margin: 0 auto;
      padding: var(--space-4) var(--space-3);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .banner-preview-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: var(--space-3);
      display: flex;
      flex-direction: column;
      gap: var(--space-2-5);
    }

    .preview-badge-label {
      align-self: flex-start;
      background: var(--badge-info-bg);
      color: var(--badge-info-text);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-extrabold);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: var(--space-1) var(--space-2-5);
      border-radius: var(--radius-full);
    }

    .categories-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: var(--touch-target-gap);
    }

    .tab-btn {
      min-height: var(--touch-target-min);
      min-width: var(--touch-target-min);
      padding: var(--space-2) var(--space-3-5, var(--space-3));
      border-radius: var(--radius-md);
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text-muted);
      font-family: inherit;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      cursor: pointer;
      white-space: nowrap;
    }

    .tab-btn.active {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-contrast);
    }

    .frames-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
      gap: var(--space-3);
      width: 100%;
    }

    .frame-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: var(--space-4) var(--space-2-5) var(--space-3);
      min-height: 152px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1-5);
      cursor: pointer;
      position: relative;
      overflow: hidden;
      font-family: inherit;
      color: var(--text);
      text-align: center;
    }

    /* Bloqueados sin bajar opacity (preserva contraste AA estricto) */
    .frame-card.locked {
      background: var(--bg-subtle);
      border-style: dashed;
    }

    .frame-card.selected {
      border-color: var(--accent-text);
      box-shadow: 0 0 0 2px var(--accent-text);
    }

    .frame-card.equipped {
      border-color: var(--accent-vibrant);
    }

    .frame-new-badge {
      position: absolute;
      top: var(--space-2);
      right: var(--space-2);
      background: var(--badge-warning-bg);
      color: var(--badge-warning-text);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-extrabold);
      padding: 2px var(--space-1-5);
      border-radius: var(--radius-sm);
    }

    .rarity-accent {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: var(--border);
    }
    .accent-uncommon { background: var(--success); }
    .accent-rare { background: var(--info); }
    .accent-epic { background: var(--accent-vibrant); }
    .accent-legendary { background: var(--warning); }

    .frame-preview {
      width: 56px;
      height: 56px;
      position: relative;
      margin-bottom: var(--space-1);
      flex-shrink: 0;
    }

    .preview-border {
      position: absolute;
      inset: -2px;
      border-radius: var(--radius-full);
    }

    .preview-avatar {
      width: 100%;
      height: 100%;
      border-radius: var(--radius-full);
      background: var(--surface-2);
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      z-index: 1;
    }

    .lock-icon { color: var(--text-subtle); }
    .check-icon { color: var(--accent-text); }

    .frame-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      color: var(--text);
      max-width: 100%;
      overflow-wrap: anywhere;
    }

    .rarity-badge,
    .rarity-pill {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-extrabold);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 2px var(--space-2);
      border-radius: var(--radius-full);
      background: var(--badge-bg-subtle);
      color: var(--badge-text);
    }

    .badge-uncommon { background: var(--badge-accent-bg); color: var(--badge-accent-text); }
    .badge-rare, .badge-epic { background: var(--badge-info-bg); color: var(--badge-info-text); }
    .badge-legendary { background: var(--badge-warning-bg); color: var(--badge-warning-text); }

    .card-progress-section {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1);
      margin-top: auto;
      padding-top: var(--space-1);
    }

    .mini-progress-track {
      width: 85%;
      height: 4px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-full);
      overflow: hidden;
    }

    .mini-progress-fill {
      height: 100%;
      background: var(--accent-vibrant);
      border-radius: inherit;
    }

    .progress-text {
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
      font-weight: var(--font-weight-semibold);
    }

    .unlocked-badge {
      font-size: var(--font-size-xs);
      color: var(--accent-text);
      font-weight: var(--font-weight-bold);
    }

    .details-panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
      box-shadow: var(--shadow-md);
    }

    .details-content {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-4);
    }

    .avatar-preview-container {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 68px;
      height: 68px;
      flex-shrink: 0;
    }

    .avatar-placeholder {
      width: 100%;
      height: 100%;
      background: var(--accent);
      color: var(--accent-contrast);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-extrabold);
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: var(--radius-full);
    }

    .details-text { flex: 1 1 200px; min-width: 0; }
    .details-title-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin-bottom: var(--space-1); }
    .details-title-row h2 { font-size: var(--font-size-lg); font-weight: var(--font-weight-extrabold); margin: 0; color: var(--text); }
    .desc { font-size: var(--font-size-sm); color: var(--text-muted); margin: 0; line-height: var(--line-height-normal); }

    .lock-requirement {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-1-5);
      margin-top: var(--space-2);
      font-size: var(--font-size-xs);
      color: var(--badge-warning-text);
      background: var(--badge-warning-bg);
      padding: var(--space-1-5) var(--space-2-5);
      border-radius: var(--radius-sm);
      font-weight: var(--font-weight-bold);
    }
    .warning-label { display: inline-flex; align-items: center; gap: var(--space-1); }

    .unlocked-requirement {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1-5);
      margin-top: var(--space-2);
      font-size: var(--font-size-xs);
      color: var(--accent-text);
      font-weight: var(--font-weight-bold);
    }

    .equip-btn {
      min-height: var(--input-min-height);
      min-width: 150px;
      padding: var(--space-2-5) var(--space-5);
      background: var(--accent);
      border: none;
      color: var(--accent-contrast);
      border-radius: var(--radius-md);
      font-family: inherit;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-extrabold);
      cursor: pointer;
    }

    .equip-btn:disabled {
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text-subtle);
      cursor: not-allowed;
    }

    .back-btn:focus-visible,
    .tab-btn:focus-visible,
    .frame-card:focus-visible,
    .equip-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    @media (hover: hover) {
      .back-btn:hover, .tab-btn:hover:not(.active), .frame-card:hover { background: var(--surface-hover); }
      .equip-btn:hover:not(:disabled) { background: var(--accent-hover); }
    }

    @media (max-width: 480px) {
      .equip-btn { width: 100%; }
    }

    @media (min-width: 768px) {
      .frame-selector { padding-bottom: var(--space-10); }
      .selector-content { padding: var(--space-6) var(--space-5); }
    }

    @media (prefers-reduced-motion: reduce) {
      .frame-selector * { animation: none !important; transition: none !important; }
    }
  `]
})
export class FrameSelectorComponent implements OnInit {
  profileService = inject(ProfileService);
  rankSvc = inject(RankService);
  private toastSvc = inject(ToastService);
  private celebration = inject(FrameCelebrationService);

  protected Math = Math;

  categories = [
    { id: 'all', label: 'Todos' },
    { id: 'basic', label: 'Básico' },
    { id: 'neon', label: 'Neón' },
    { id: 'premium', label: 'Premium' },
    { id: 'elemental', label: 'Elemental' },
    { id: 'special', label: 'Especial' }
  ];

  activeCategory = signal<string>('all');
  selectedFrame = signal<Frame | null>(null);
  loading = signal<boolean>(false);

  currentFrame = this.profileService.equippedFrame;
  userXp = computed(() => this.profileService.profile()?.xp || this.rankSvc.athleteRank()?.xpTotal || 0);
  userRank = computed(() => this.profileService.profile()?.rank || this.rankSvc.fullRank()?.rank?.name || 'Rookie');

  initials = computed(() => {
    const name = this.profileService.profile()?.full_name ?? '';
    return name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  });

  filteredFrames = computed(() => {
    const category = this.activeCategory();
    if (category === 'all') return FRAME_CATALOG;
    return FRAME_CATALOG.filter(f => f.category === category);
  });

  async ngOnInit() {
    await this.rankSvc.load();
    await this.profileService.load();

    const equippedId = this.currentFrame();
    const frame = FRAME_CATALOG.find(f => f.id === equippedId) ?? FRAME_CATALOG[0];
    if (frame) {
      this.selectedFrame.set(frame);
    }
  }

  onCategoryKeydown(event: KeyboardEvent, index: number): void {
    let next = -1;
    if (event.key === 'ArrowRight') next = (index + 1) % this.categories.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + this.categories.length) % this.categories.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = this.categories.length - 1;
    if (next === -1) return;
    event.preventDefault();
    const cat = this.categories[next];
    this.activeCategory.set(cat.id);
    document.getElementById(`frame-cat-${cat.id}`)?.focus();
  }

  isUnlocked(frame: Frame): boolean {
    const isCoach = this.profileService.profile()?.height_cm === -1;
    if (isCoach) return true;
    return isFrameUnlocked(frame, this.userXp(), this.userRank());
  }

  getProgressPercent(frame: Frame): number {
    if (!frame.unlockXp) return 100;
    return Math.min(100, Math.round((this.userXp() / frame.unlockXp) * 100));
  }

  selectFrame(frame: Frame) {
    this.selectedFrame.set(frame);
  }

  async equipFrame(frame: Frame) {
    if (!isFrameUnlocked(frame, this.userXp(), this.userRank())) return;

    this.loading.set(true);
    try {
      await this.profileService.updateEquippedFrame(frame.id);
      this.toastSvc.success('¡Marco equipado!', `Has equipado el marco "${frame.name}" correctamente.`);
      this.celebration.celebrateEquip(
        frame.id,
        frame.rarity as any,
        (frame as any).isNewlyUnlocked || false
      );
    } catch (err: any) {
      console.error(err);
      this.toastSvc.error('Error', 'No se pudo equipar el marco. Inténtalo de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }

  getRarityLabel(rarity: Frame['rarity']): string {
    return RARITY_LABELS[rarity];
  }

  goBack() {
    window.history.back();
  }
}
