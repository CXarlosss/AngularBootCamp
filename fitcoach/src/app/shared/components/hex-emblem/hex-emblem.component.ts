import { Component, ChangeDetectionStrategy, Input, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PROGRESSION_RANKS } from '../../../core/progression/progression.catalog';
import { RankId, RankTierDef } from '../../../core/progression/progression.models';

export type HexEmblemSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_PX: Record<HexEmblemSize, number> = {
  xs: 36,
  sm: 48,
  md: 64,
  lg: 80,
  xl: 104,
};

let nextEmblemUid = 0;

@Component({
  selector: 'fc-hex-emblem',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div
      class="hex-emblem"
      [class.is-locked]="lockedSig()"
      [class.is-floating]="floatingSig() && !lockedSig()"
      [class.is-legend]="resolvedRank().id === 'leyenda' && !lockedSig()"
      [style.--hex-size.px]="pixelSize()"
      [style.--hex-accent]="accentColor()"
      [style.--hex-dark]="darkColor()"
      [attr.aria-label]="ariaLabel()"
      role="img"
    >
      <svg
        class="hex-svg"
        viewBox="0 0 100 100"
        [attr.width]="pixelSize()"
        [attr.height]="pixelSize()"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient [attr.id]="faceGradId" x1="15%" y1="8%" x2="85%" y2="92%">
            <stop offset="0%" [attr.stop-color]="accentColor()" />
            <stop offset="100%" [attr.stop-color]="darkColor()" />
          </linearGradient>

          <linearGradient [attr.id]="rimGradId" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" [attr.stop-color]="rimHighlight()" />
            <stop offset="50%" [attr.stop-color]="accentColor()" />
            <stop offset="100%" [attr.stop-color]="darkColor()" />
          </linearGradient>

          <clipPath [attr.id]="clipId">
            <polygon points="50,10 86,30 86,70 50,90 14,70 14,30" />
          </clipPath>
        </defs>

        <!-- Halo exterior sutil -->
        <polygon
          class="hex-outer-ring"
          points="50,3 93,27 93,73 50,97 7,73 7,27"
          [attr.fill]="outerBg()"
          [attr.stroke]="'url(#' + rimGradId + ')'"
          stroke-width="3.2"
          stroke-linejoin="round"
        />

        <!-- Cara principal hexagonal -->
        <polygon
          points="50,10 86,30 86,70 50,90 14,70 14,30"
          [attr.fill]="'url(#' + faceGradId + ')'"
          stroke="rgba(9, 9, 11, 0.55)"
          stroke-width="1.5"
          stroke-linejoin="round"
        />

        <!-- Faceta superior diagonal para volumen metálico -->
        <polygon
          points="50,10 86,30 50,49 14,30"
          fill="rgba(255, 255, 255, 0.16)"
        />

        <!-- Bisel interno -->
        <polygon
          points="50,15 81,32.5 81,67.5 50,85 19,67.5 19,32.5"
          fill="none"
          stroke="rgba(248, 250, 252, 0.24)"
          stroke-width="1.1"
          stroke-linejoin="round"
        />

        <!-- Brillo diagonal animado (CSS puro, desactivado con prefers-reduced-motion) -->
        @if (shineSig() && !lockedSig()) {
          <g [attr.clip-path]="'url(#' + clipId + ')'">
            <rect
              class="hex-sheen-bar"
              x="-60"
              y="-15"
              width="34"
              height="130"
              fill="rgba(255, 255, 255, 0.28)"
              transform="rotate(24 50 50)"
            />
          </g>
        }

        <!-- Símbolo del rango -->
        <text
          x="50"
          y="53"
          text-anchor="middle"
          dominant-baseline="central"
          class="hex-symbol"
          [attr.font-size]="symbolFontSize()"
          [attr.fill]="symbolColor()"
        >
          {{ resolvedRank().symbol }}
        </text>
      </svg>

      @if (divisionLabelSig(); as div) {
        <span class="hex-division-pill font-display" aria-hidden="true">{{ div }}</span>
      }
    </div>
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .hex-emblem {
      position: relative;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: var(--hex-size, 64px);
      height: var(--hex-size, 64px);
      filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.48));
    }

    .hex-emblem.is-legend {
      filter:
        drop-shadow(0 0 12px rgba(240, 171, 252, 0.42))
        drop-shadow(0 6px 16px rgba(16, 185, 129, 0.35));
    }

    .hex-emblem.is-locked {
      filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.35));
    }

    .hex-emblem.is-floating {
      animation: hexSoftFloat 4.2s ease-in-out infinite;
      will-change: transform;
    }

    .hex-svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    .hex-symbol {
      font-family: var(--font-display, 'Chakra Petch', sans-serif);
      font-weight: 700;
      paint-order: stroke;
      stroke: rgba(9, 9, 11, 0.72);
      stroke-width: 3px;
      stroke-linejoin: round;
      letter-spacing: -0.04em;
    }

    .hex-sheen-bar {
      animation: hexSheenSweep 5.8s ease-in-out infinite;
    }

    .hex-division-pill {
      position: absolute;
      bottom: -6px;
      left: 50%;
      transform: translateX(-50%);
      background: #09090B;
      color: #F8FAFC;
      border: 1.5px solid var(--hex-accent, #334155);
      border-radius: 9999px;
      padding: 1px 8px;
      font-size: 0.75rem;
      font-weight: 700;
      line-height: 1.25;
      letter-spacing: 0.06em;
      white-space: nowrap;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.55);
    }

    @keyframes hexSoftFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-4px); }
    }

    @keyframes hexSheenSweep {
      0%, 58% { transform: translateX(0) rotate(24deg); opacity: 0; }
      66% { opacity: 0.95; }
      88% { transform: translateX(155px) rotate(24deg); opacity: 0; }
      100% { transform: translateX(155px) rotate(24deg); opacity: 0; }
    }

    @media (prefers-reduced-motion: reduce) {
      .hex-emblem.is-floating,
      .hex-sheen-bar {
        animation: none !important;
        transform: none !important;
      }

      .hex-sheen-bar {
        display: none;
      }
    }
  `],
})
export class HexEmblemComponent {
  private readonly uid = ++nextEmblemUid;

  private readonly _rank = signal<RankTierDef | null>(null);
  private readonly _rankId = signal<RankId | null>(null);
  private readonly _level = signal<number | null>(null);
  private readonly _size = signal<HexEmblemSize>('md');
  private readonly _locked = signal<boolean>(false);
  private readonly _floating = signal<boolean>(false);
  private readonly _shine = signal<boolean>(false);
  private readonly _divisionLabel = signal<string | null>(null);

  @Input() set rank(v: RankTierDef | null) { this._rank.set(v ?? null); }
  @Input() set rankId(v: RankId | null) { this._rankId.set(v ?? null); }
  @Input() set level(v: number | null) { this._level.set(v ?? null); }
  @Input() set size(v: HexEmblemSize) { this._size.set(v ?? 'md'); }
  @Input() set locked(v: boolean) { this._locked.set(Boolean(v)); }
  @Input() set floating(v: boolean) { this._floating.set(Boolean(v)); }
  @Input() set shine(v: boolean) { this._shine.set(Boolean(v)); }
  @Input() set divisionLabel(v: string | null) { this._divisionLabel.set(v ?? null); }

  protected readonly lockedSig = this._locked.asReadonly();
  protected readonly floatingSig = this._floating.asReadonly();
  protected readonly shineSig = this._shine.asReadonly();
  protected readonly divisionLabelSig = this._divisionLabel.asReadonly();

  protected readonly faceGradId = `fc-hex-face-${this.uid}`;
  protected readonly rimGradId = `fc-hex-rim-${this.uid}`;
  protected readonly clipId = `fc-hex-clip-${this.uid}`;

  protected readonly resolvedRank = computed<RankTierDef>(() => {
    const direct = this._rank();
    if (direct) return direct;

    const id = this._rankId();
    if (id) {
      const found = PROGRESSION_RANKS.find((r) => r.id === id);
      if (found) return found;
    }

    const lvl = this._level();
    if (lvl !== null) {
      const idx = Math.max(0, Math.min(PROGRESSION_RANKS.length - 1, Math.floor(lvl)));
      return PROGRESSION_RANKS[idx];
    }

    return PROGRESSION_RANKS[0];
  });

  protected readonly pixelSize = computed(() => SIZE_PX[this._size()] ?? 64);

  protected readonly accentColor = computed(() =>
    this._locked() ? '#475569' : this.resolvedRank().color
  );

  protected readonly darkColor = computed(() =>
    this._locked() ? '#18181B' : this.resolvedRank().darkColor
  );

  protected readonly rimHighlight = computed(() =>
    this._locked() ? '#64748B' : '#F8FAFC'
  );

  protected readonly outerBg = computed(() =>
    this._locked() ? '#09090B' : '#18181B'
  );

  protected readonly symbolColor = computed(() =>
    this._locked() ? '#94A3B8' : '#F8FAFC'
  );

  protected readonly symbolFontSize = computed(() => {
    const sym = this.resolvedRank().symbol;
    return sym.length > 1 ? 26 : 34;
  });

  protected readonly ariaLabel = computed(() => {
    const r = this.resolvedRank();
    const div = this._divisionLabel();
    const status = this._locked() ? ' (bloqueado)' : '';
    return `Emblema de rango ${r.name}${div ? ' ' + div : ''}${status}`;
  });
}
