import { Component, ChangeDetectionStrategy, Input, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProfileService } from '../profile.service';
import { RankService } from '../../../../core/services/rank.service';
import { ProgressionService } from '../../../../core/services/progression.service';
import {
  resolveBannerVisual,
  resolveColorVisual,
  resolveFrameVisual,
  resolveTextureClass,
} from '../../../../core/progression/cosmetic-visuals';

@Component({
  selector: 'app-profile-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div
      class="profile-banner"
      [class]="bannerRootClass()"
      [style.background]="bannerBackground()"
      [style.--banner-glow]="resolvedGlow()"
    >
      <!-- Capa de brillo diagonal animada (respeta prefers-reduced-motion) -->
      <div class="banner-shine" aria-hidden="true"></div>

      <!-- Capa de textura (solo si no hay banner preset o si aplica patrón) -->
      @if (!activeBannerVisual() && patternClass()) {
        <div class="banner-pattern" [class]="patternClass()" aria-hidden="true"></div>
      }

      <!-- Gradiente oscuro inferior para contraste AA de textos -->
      <div class="banner-overlay" aria-hidden="true"></div>

      <div class="banner-content">
        <!-- Avatar con marco equipado (nuevo catálogo o Legado) -->
        <div
          class="avatar-container"
          [style.width.px]="avatarSize()"
          [style.height.px]="avatarSize()"
        >
          <div
            class="avatar-frame-wrapper"
            [class]="frameClass()"
            [class.frame-lg]="sizeSig() !== 'sm'"
          >
            @if (avatarUrl() && !imgError()) {
              <img
                [src]="avatarUrl()"
                [attr.width]="avatarSize()"
                [attr.height]="avatarSize()"
                alt="Foto de perfil"
                (error)="imgError.set(true)"
              />
            } @else {
              <div class="avatar-placeholder font-display" [style.font-size.px]="placeholderFontSize()">
                {{ displayInitials() }}
              </div>
            }
          </div>
        </div>

        <!-- Información del atleta (sin «Nivel X») -->
        <div class="athlete-info">
          <h2 class="display-name font-display">{{ displayName() }}</h2>
          @if (sizeSig() !== 'sm') {
            <div class="badges-row">
              <div
                class="rank-badge font-display"
                [style.border-color]="rankColor() + '66'"
                [style.background]="'linear-gradient(135deg, ' + rankColor() + '26, rgba(9,9,11,0.68))'"
              >
                <span class="rank-symbol" aria-hidden="true">{{ rankSymbol() }}</span>
                <span class="rank-name">{{ rankLabel() }}</span>
              </div>

              @if (titleLabel(); as title) {
                <span class="title-pill font-display">♛ {{ title }}</span>
              }
            </div>
            @if (bio()) {
              <p class="bio">{{ bio() }}</p>
            }
            @if (displayGoal()) {
              <p class="banner-goal">{{ displayGoalEmoji() }} {{ displayGoal() }}</p>
            }
          }
        </div>

        <!-- XP total solo en tamaño lg -->
        @if (sizeSig() === 'lg' && xp() >= 0) {
          <div class="xp-badge" [style.border-color]="rankColor() + '55'">
            <span class="xp-label">EXPERIENCIA</span>
            <span class="xp-num font-display tabular-nums">{{ xp() | number }} XP</span>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .profile-banner {
      position: relative;
      border-radius: var(--radius-lg, 18px);
      overflow: hidden;
      color: #F8FAFC;
      display: flex;
      align-items: center;
      padding: var(--space-4) var(--space-5);
      min-height: 100px;
      border: 1px solid rgba(248, 250, 252, 0.16);
      box-shadow: var(--shadow-md), 0 0 22px var(--banner-glow, transparent);
      box-sizing: border-box;
      width: 100%;
    }

    /* Capa de arte CSS/SVG para banners nombrados */
    .profile-banner::before {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 1;
    }

    .profile-banner::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      padding: 1px;
      background: linear-gradient(to bottom, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.02));
      -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      pointer-events: none;
      z-index: 3;
    }

    .profile-banner.sm { padding: var(--space-2) var(--space-3); min-height: 60px; border-radius: var(--radius-md, 14px); }
    .profile-banner.md { padding: var(--space-3-5, 14px) var(--space-4); min-height: 104px; border-radius: var(--radius-lg, 18px); }
    .profile-banner.lg {
      padding: calc(var(--touch-target-min, 44px) + var(--space-5)) var(--space-5) var(--space-5);
      min-height: 156px;
      flex-direction: column;
      align-items: flex-start;
      justify-content: flex-end;
      gap: var(--space-3);
      border-radius: var(--radius-xl, 22px);
    }

    @keyframes shine {
      0% { transform: translateX(-160%) skewX(-18deg); }
      45% { transform: translateX(220%) skewX(-18deg); }
      100% { transform: translateX(220%) skewX(-18deg); }
    }

    .banner-shine {
      position: absolute;
      top: 0;
      left: 0;
      width: 48%;
      height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
      transform: translateX(-160%) skewX(-18deg);
      animation: shine 7.5s ease-in-out infinite;
      z-index: 2;
      pointer-events: none;
    }

    .banner-pattern {
      position: absolute;
      inset: 0;
      opacity: 0.42;
      pointer-events: none;
      z-index: 1;
    }

    .banner-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgba(9, 9, 11, 0.82) 0%,
        rgba(9, 9, 11, 0.36) 62%,
        rgba(9, 9, 11, 0.16) 100%
      );
      z-index: 2;
      pointer-events: none;
    }

    .banner-content {
      position: relative;
      z-index: 4;
      display: flex;
      align-items: center;
      gap: var(--space-4);
      width: 100%;
      flex-wrap: wrap;
    }

    .profile-banner.lg .banner-content {
      flex-direction: row;
      align-items: flex-end;
      justify-content: space-between;
    }

    .avatar-container {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      position: relative;
      z-index: 5;
      aspect-ratio: 1 / 1;
    }

    .avatar-frame-wrapper { width: 100%; height: 100%; position: relative; aspect-ratio: 1 / 1; }
    .avatar-frame-wrapper img { width: 100%; height: 100%; aspect-ratio: 1 / 1; object-fit: cover; border-radius: 50%; }

    .avatar-placeholder {
      width: 100%;
      height: 100%;
      background: rgba(9, 9, 11, 0.55);
      color: #F8FAFC;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      border-radius: 50%;
      border: 1px solid rgba(248, 250, 252, 0.22);
    }

    .athlete-info { flex: 1; min-width: 140px; }

    .display-name {
      font-size: var(--font-size-fluid-xl);
      font-weight: 700;
      margin: 0;
      color: #F8FAFC;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.65);
      line-height: var(--line-height-tight);
      overflow-wrap: anywhere;
    }
    .profile-banner.sm .display-name { font-size: var(--font-size-base); }

    .badges-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
    }

    .rank-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--font-size-xs);
      font-weight: 700;
      color: #F8FAFC;
      border: 1px solid rgba(248, 250, 252, 0.22);
      padding: 3px 10px;
      border-radius: var(--radius-full);
      backdrop-filter: blur(8px);
      background: rgba(9, 9, 11, 0.64);
    }

    .title-pill {
      display: inline-flex;
      align-items: center;
      font-size: var(--font-size-xs);
      font-weight: 700;
      color: #F8FAFC;
      background: linear-gradient(90deg, rgba(240, 171, 252, 0.28), rgba(16, 185, 129, 0.28));
      border: 1px solid rgba(240, 171, 252, 0.65);
      padding: 3px 10px;
      border-radius: var(--radius-full);
    }

    .bio {
      margin: var(--space-2) 0 0;
      font-size: var(--font-size-xs);
      color: #CBD5E1;
      line-height: 1.4;
      max-width: 340px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .banner-goal {
      font-size: var(--font-size-xs);
      color: #E2E8F0;
      margin: 6px 0 0;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .xp-badge {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      background: rgba(9, 9, 11, 0.72);
      border: 1px solid rgba(248, 250, 252, 0.18);
      padding: 6px 12px;
      border-radius: var(--radius-md, 14px);
      backdrop-filter: blur(8px);
      flex-shrink: 0;
    }

    .xp-label { font-size: 0.75rem; font-weight: 700; color: #CBD5E1; letter-spacing: 0.05em; }
    .xp-num   { font-size: var(--font-size-sm); font-weight: 700; color: #F8FAFC; }

    @media (prefers-reduced-motion: reduce) {
      .banner-shine { animation: none !important; display: none; }
    }

    /* ── Patrones Legado retrocompatibles ── */
    .pat-marble { background-image: repeating-linear-gradient(45deg, rgba(255,255,255,.08) 0 1px, transparent 1px 10px); }
    .pat-stone  { background-image: repeating-linear-gradient(0deg, rgba(0,0,0,.12) 0 1px, transparent 1px 6px), repeating-linear-gradient(90deg, rgba(0,0,0,.12) 0 1px, transparent 1px 6px); }
    .pat-waves  { background-image: repeating-linear-gradient(-45deg, transparent 0 5px, rgba(255,255,255,.12) 5px 6px); }
    .pat-dots   { background-image: radial-gradient(circle, rgba(255,255,255,.22) 1.5px, transparent 1.5px); background-size: 10px 10px; }
    .pat-stars  { background-image: radial-gradient(circle, rgba(255,255,255,.28) 1px, transparent 1px); background-size: 16px 16px; }
    .pat-diag   { background-image: repeating-linear-gradient(60deg, rgba(255,255,255,.1) 0 1px, transparent 1px 12px); }
    .pat-bigdots { background-image: radial-gradient(circle, rgba(255,255,255,.2) 3px, transparent 3px); background-size: 18px 18px; }
    .pat-diamond { background-image: repeating-linear-gradient(45deg, rgba(255,255,255,.08) 0 1px, transparent 1px 14px), repeating-linear-gradient(-45deg, rgba(255,255,255,.08) 0 1px, transparent 1px 14px); }
    .pat-fire   { background-image: radial-gradient(ellipse at 20% 100%, rgba(255,80,0,.45) 0%, transparent 45%), radial-gradient(ellipse at 80% 100%, rgba(220,38,38,.45) 0%, transparent 45%); }
    .pat-hex    { background-image: linear-gradient(120deg, rgba(255,255,255,.08) 25%, transparent 25%), linear-gradient(60deg, rgba(255,255,255,.08) 25%, transparent 25%); background-size: 16px 27px; }
    .pat-circuit { background-image: repeating-linear-gradient(0deg, rgba(29,158,117,.16) 0 1px, transparent 1px 20px), repeating-linear-gradient(90deg, rgba(29,158,117,.16) 0 1px, transparent 1px 20px); }
  `],
})
export class ProfileBannerComponent {
  private readonly profileSvc = inject(ProfileService);
  private readonly rankSvc = inject(RankService);
  private readonly progressionSvc = inject(ProgressionService);

  private readonly _useCurrentUser = signal<boolean>(false);
  private readonly _profileData = signal<any>(null);
  private readonly _size = signal<'sm' | 'md' | 'lg'>('md');
  private readonly _name = signal<string | null>(null);
  private readonly _initials = signal<string | null>(null);
  private readonly _rankLevel = signal<number | null>(null);
  private readonly _rankName = signal<string | null>(null);
  private readonly _rankEmoji = signal<string | null>(null);
  private readonly _divLabel = signal<string | null>(null);
  private readonly _xpTotal = signal<number | null>(null);
  private readonly _goal = signal<string | null>(null);
  private readonly _goalEmoji = signal<string | null>(null);
  private readonly _equippedFrame = signal<string | null>(null);
  private readonly _bannerColor = signal<string | null>(null);
  private readonly _bannerPattern = signal<string | null>(null);
  private readonly _bannerPreset = signal<string | null>(null);
  private readonly _equippedTitle = signal<string | null>(null);
  private readonly _glowColor = signal<string | null>(null);

  @Input() set useCurrentUser(v: boolean) { this._useCurrentUser.set(Boolean(v)); }
  @Input() set profileData(v: any) { this._profileData.set(v ?? null); }
  @Input() set size(v: 'sm' | 'md' | 'lg') { this._size.set(v ?? 'md'); }
  @Input() set name(v: string | null) { this._name.set(v ?? null); }
  @Input() set initials(v: string | null) { this._initials.set(v ?? null); }
  @Input() set rankLevel(v: number | null) { this._rankLevel.set(v ?? null); }
  @Input() set rankName(v: string | null) { this._rankName.set(v ?? null); }
  @Input() set rankEmoji(v: string | null) { this._rankEmoji.set(v ?? null); }
  @Input() set divLabel(v: string | null) { this._divLabel.set(v ?? null); }
  @Input() set xpTotal(v: number | null) { this._xpTotal.set(v ?? null); }
  @Input() set goal(v: string | null) { this._goal.set(v ?? null); }
  @Input() set goalEmoji(v: string | null) { this._goalEmoji.set(v ?? null); }
  @Input() set equippedFrame(v: string | null) { this._equippedFrame.set(v ?? null); }
  @Input() set bannerColor(v: string | null) { this._bannerColor.set(v ?? null); }
  @Input() set bannerPattern(v: string | null) { this._bannerPattern.set(v ?? null); }
  @Input() set bannerPreset(v: string | null) { this._bannerPreset.set(v ?? null); }
  @Input() set equippedTitle(v: string | null) { this._equippedTitle.set(v ?? null); }
  @Input() set glowColor(v: string | null) { this._glowColor.set(v ?? null); }

  protected readonly sizeSig = this._size.asReadonly();
  protected readonly imgError = signal(false);

  protected readonly resolvedProfile = computed(() => {
    if (this._useCurrentUser()) return this.profileSvc.profile();
    if (this._profileData()) return this._profileData();
    return null;
  });

  protected readonly displayName = computed(() => this.resolvedProfile()?.full_name ?? this._name() ?? 'Atleta');

  protected readonly displayInitials = computed(() => {
    if (this._initials()) return this._initials()!;
    return this.displayName().split(' ').filter(Boolean).map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) || 'AT';
  });

  protected readonly avatarUrl = computed(() => this.resolvedProfile()?.avatar_url ?? null);

  protected readonly athleteRank = computed(() => {
    if (this._useCurrentUser()) {
      const liveRank = this.rankSvc.athleteRank();
      if (liveRank) return this.rankSvc.calcFullRank(liveRank.xpTotal);
    }
    if (this._xpTotal() !== null) {
      return this.rankSvc.calcFullRank(this._xpTotal()!);
    }
    const profile = this.resolvedProfile();
    if (profile && typeof profile.xp === 'number') {
      return this.rankSvc.calcFullRank(profile.xp);
    }
    return this.rankSvc.calcFullRank(0);
  });

  protected readonly rankColor = computed(() => this.athleteRank()?.rank.color ?? '#A1A1AA');
  protected readonly rankSymbol = computed(() => this._rankEmoji() ?? this.athleteRank()?.rank.symbol ?? '★');
  protected readonly rankLabel = computed(() => {
    const ar = this.athleteRank();
    const rName = this._rankName() ?? ar?.rank.name ?? 'Recluta';
    const div = this._divLabel() !== null ? this._divLabel() : (ar?.divLabel ?? '');
    return div ? `${rName} ${div}` : rName;
  });

  protected readonly xp = computed(() => {
    if (this._useCurrentUser()) {
      const live = this.rankSvc.athleteRank();
      if (live) return live.xpTotal;
    }
    return this._xpTotal() ?? this.resolvedProfile()?.xp ?? 0;
  });

  protected readonly bio = computed(() => this.resolvedProfile()?.bio ?? null);
  protected readonly displayGoal = computed(() => this._goal() ?? null);
  protected readonly displayGoalEmoji = computed(() => this._goalEmoji() ?? '');

  protected readonly resolvedFrame = computed(() => {
    if (this._equippedFrame() !== null) return this._equippedFrame()!;
    if (this._useCurrentUser()) {
      const eq = this.progressionSvc.equipped().frame;
      if (eq && eq !== 'none') return eq;
    }
    return this.resolvedProfile()?.equipped_frame ?? 'none';
  });

  protected readonly resolvedColor = computed(() => {
    if (this._bannerColor() !== null) return this._bannerColor()!;
    if (this._useCurrentUser()) {
      return this.progressionSvc.equipped().color;
    }
    return this.resolvedProfile()?.banner_color ?? 'color_gris_acero';
  });

  protected readonly resolvedTexture = computed(() => {
    if (this._bannerPattern() !== null) return this._bannerPattern()!;
    if (this._useCurrentUser()) {
      return this.progressionSvc.equipped().texture;
    }
    return this.resolvedProfile()?.banner_pattern ?? null;
  });

  protected readonly resolvedBannerPreset = computed(() => {
    if (this._bannerPreset() !== null) return this._bannerPreset();
    if (this._useCurrentUser()) {
      return this.progressionSvc.equipped().banner;
    }
    const col = this.resolvedProfile()?.banner_color;
    return typeof col === 'string' && col.startsWith('banner_') ? col : null;
  });

  protected readonly titleLabel = computed(() => {
    const raw = this._equippedTitle() ?? (this._useCurrentUser() ? this.progressionSvc.equipped().title : null);
    if (!raw || raw === 'none') return null;
    return raw === 'title_leyenda' ? 'Leyenda' : raw;
  });

  protected readonly activeBannerVisual = computed(() => resolveBannerVisual(this.resolvedBannerPreset()));

  protected readonly bannerRootClass = computed(() => {
    const presetClass = this.activeBannerVisual()?.cssClass ?? '';
    return `profile-banner ${this._size()} ${presetClass}`.trim();
  });

  protected readonly bannerBackground = computed(() => {
    const preset = this.activeBannerVisual();
    if (preset) return preset.background;
    return resolveColorVisual(this.resolvedColor()).gradient;
  });

  protected readonly resolvedGlow = computed(() => {
    if (this._glowColor()) return this._glowColor()!;
    const preset = this.activeBannerVisual();
    if (preset) return preset.glow;
    return resolveColorVisual(this.resolvedColor()).glow;
  });

  protected readonly patternClass = computed(() => resolveTextureClass(this.resolvedTexture()));
  protected readonly frameClass = computed(() => resolveFrameVisual(this.resolvedFrame()).cssClass);

  protected readonly avatarSize = computed(() => ({ sm: 40, md: 52, lg: 68 }[this._size()]));
  protected readonly placeholderFontSize = computed(() => ({ sm: 14, md: 18, lg: 22 }[this._size()]));
}
