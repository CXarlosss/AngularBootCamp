import {
  Component,
  ChangeDetectionStrategy,
  OnInit,
  inject,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import {
  ProgressionService,
  RewardCatalogEntry,
} from '../../../core/services/progression.service';
import { ProfileService } from '../profile/profile.service';
import { AuthService } from '../../../core/auth/auth.service';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';
import { ToastService } from '../../../shared/services/toast/toast.service';
import {
  COSMETIC_RARITY_LABELS,
  resolveBannerVisual,
  resolveColorVisual,
  resolveFrameVisual,
  resolveTextureClass,
} from '../../../core/progression/cosmetic-visuals';
import { COSMETIC_COLLECTIONS } from '../../../core/progression/progression.catalog';

type CategoryFilter = 'all' | 'rank' | 'milestone' | 'militar' | 'neon' | 'fantasia' | 'legacy';
type StatusFilter = 'all' | 'unlocked' | 'locked';

const SLOT_LABELS: Record<RewardCatalogEntry['slot'], string> = {
  color: 'Color',
  texture: 'Textura',
  frame: 'Marco',
  banner: 'Banner',
  title: 'Título',
};

@Component({
  selector: 'app-rewards-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, FcIconComponent],
  template: `
    <div class="rewards-screen">
      <header class="rewards-header">
        <a class="back-btn" routerLink="/client/profile" aria-label="Volver al perfil">
          <fc-icon name="arrow-left" [size]="20" aria-hidden="true"></fc-icon>
        </a>

        <div class="header-titles">
          <h1 class="font-display">Recompensas</h1>
          <p class="header-sub">Desbloqueos, requisitos y colecciones</p>
        </div>

        <a class="editor-cta font-display" routerLink="/client/profile/banner">
          <fc-icon name="palette" [size]="15" aria-hidden="true"></fc-icon>
          <span>Editor</span>
        </a>
      </header>

      <div class="rewards-body">
        <!-- Aviso honesto cuando sprint17a no está aplicada -->
        @if (progression.usingLegacyFallback()) {
          <section class="legacy-notice" role="status">
            <fc-icon name="info" [size]="16" aria-hidden="true"></fc-icon>
            <p>
              <strong>Servidor sin sprint17a:</strong> solo se muestran como desbloqueados tus cosméticos guardados actualmente (<strong>Legado</strong>). No se muestran desbloqueos ni progresos inventados.
            </p>
          </section>
        } @else {
          <section class="summary-card" aria-label="Resumen de recompensas">
            <div class="summary-row tabular-nums">
              <span class="summary-label font-display">Colección desbloqueada</span>
              <span class="summary-count font-display">
                {{ unlockedCount() }} / {{ allRewards().length }}
              </span>
            </div>
            <div
              class="summary-bar"
              role="progressbar"
              aria-label="Porcentaje de recompensas desbloqueadas"
              aria-valuemin="0"
              aria-valuemax="100"
              [attr.aria-valuenow]="unlockedPct()"
            >
              <div class="summary-bar-fill" [style.width.%]="unlockedPct()"></div>
            </div>
          </section>
        }

        <!-- Filtro de estado: Todas / Desbloqueadas / Bloqueadas -->
        <div class="status-tabs" role="tablist" aria-label="Filtrar por estado">
          <button
            type="button"
            role="tab"
            class="status-tab font-display"
            [class.active]="statusFilter() === 'all'"
            [attr.aria-selected]="statusFilter() === 'all' ? 'true' : 'false'"
            (click)="statusFilter.set('all')"
          >
            Todas ({{ allRewards().length }})
          </button>
          <button
            type="button"
            role="tab"
            class="status-tab font-display"
            [class.active]="statusFilter() === 'unlocked'"
            [attr.aria-selected]="statusFilter() === 'unlocked' ? 'true' : 'false'"
            (click)="statusFilter.set('unlocked')"
          >
            Desbloqueadas ({{ unlockedCount() }})
          </button>
          <button
            type="button"
            role="tab"
            class="status-tab font-display"
            [class.active]="statusFilter() === 'locked'"
            [attr.aria-selected]="statusFilter() === 'locked' ? 'true' : 'false'"
            (click)="statusFilter.set('locked')"
          >
            Bloqueadas ({{ lockedCount() }})
          </button>
        </div>

        <!-- Filtros de origen y colecciones -->
        <div class="category-chips" role="group" aria-label="Filtrar por categoría">
          @for (cat of categories; track cat.id) {
            <button
              type="button"
              class="cat-chip"
              [class.active]="categoryFilter() === cat.id"
              [attr.aria-pressed]="categoryFilter() === cat.id ? 'true' : 'false'"
              [style.--chip-accent]="cat.accent ?? '#10B981'"
              (click)="categoryFilter.set(cat.id)"
            >
              @if (cat.accent) {
                <span class="cat-dot" [style.background]="cat.accent" aria-hidden="true"></span>
              }
              <span>{{ cat.label }}</span>
            </button>
          }
        </div>

        <!-- Rejilla de recompensas (2 col móvil) -->
        @if (filteredRewards().length === 0) {
          <div class="empty-state">
            <fc-icon name="award" [size]="28" aria-hidden="true"></fc-icon>
            <p class="empty-title font-display">Sin elementos en este filtro</p>
            <p class="empty-sub">Prueba otra categoría o estado para ver el resto del catálogo.</p>
          </div>
        } @else {
          <section class="rewards-grid" aria-label="Listado de recompensas">
            @for (item of filteredRewards(); track item.id) {
              <article
                class="reward-card"
                [class.is-locked]="!item.unlocked"
                [class.is-equipped]="item.equipped"
              >
                <!-- Miniatura CSS/SVG -->
                <div class="reward-thumb" aria-hidden="true">
                  @switch (item.slot) {
                    @case ('color') {
                      <div class="thumb-fill" [style.background]="colorGradient(item.id)"></div>
                    }
                    @case ('texture') {
                      <div
                        class="thumb-fill"
                        [style.background]="colorGradient(progression.equipped().color)"
                      >
                        <div class="thumb-tex" [class]="textureClass(item.id)"></div>
                      </div>
                    }
                    @case ('frame') {
                      <div class="thumb-frame-stage">
                        <div class="avatar-frame-wrapper" [class]="frameClass(item.id)">
                          <div class="thumb-avatar-circle font-display">{{ initials() }}</div>
                        </div>
                      </div>
                    }
                    @case ('banner') {
                      <div
                        class="thumb-fill thumb-banner"
                        [class]="bannerClass(item.id)"
                        [style.background]="bannerBackground(item.id)"
                      ></div>
                    }
                    @case ('title') {
                      <div class="thumb-title-stage">
                        <span class="title-preview-badge font-display">♛ {{ item.name }}</span>
                      </div>
                    }
                  }

                  <span class="slot-tag font-display">{{ slotLabel(item.slot) }}</span>

                  @if (!item.unlocked) {
                    <span class="state-icon lock">
                      <fc-icon name="lock" [size]="12"></fc-icon>
                    </span>
                  } @else if (item.equipped) {
                    <span class="state-icon check">
                      <fc-icon name="check" [size]="12"></fc-icon>
                    </span>
                  }
                </div>

                <!-- Identidad, pills y requisito -->
                <div class="reward-meta">
                  <h2 class="reward-name font-display">{{ item.name }}</h2>

                  <div class="reward-pills">
                    @if (item.isLegacy) {
                      <span class="pill legacy">Legado</span>
                    } @else {
                      <span class="pill" [class]="'pill fc-rarity-' + item.rarity">
                        {{ rarityLabel(item.rarity) }}
                      </span>
                    }

                    @if (collectionName(item.collectionId); as col) {
                      <span
                        class="pill collection"
                        [style.border-color]="collectionAccent(item.collectionId)"
                      >
                        {{ col }}
                      </span>
                    }
                  </div>

                  <p class="reward-req">
                    @if (!item.unlocked) {
                      <fc-icon name="lock" [size]="11" aria-hidden="true"></fc-icon>
                    }
                    <span>{{ item.requirementLabel }}</span>
                  </p>

                  <!-- Progreso real solo si viene del servidor con sprint17a -->
                  @if (item.progress; as prog) {
                    <div class="reward-progress">
                      <div class="mini-bar">
                        <div class="mini-bar-fill" [style.width.%]="prog.pct"></div>
                      </div>
                      <span class="mini-label tabular-nums">{{ prog.label }}</span>
                    </div>
                  }

                  <!-- Acción inferior -->
                  <div class="reward-action">
                    @if (!item.unlocked) {
                      <span class="locked-lbl">Bloqueado</span>
                    } @else if (item.equipped) {
                      <span class="equipped-lbl font-display">Equipado</span>
                    } @else {
                      <button
                        type="button"
                        class="equip-btn font-display"
                        [disabled]="equippingId() === item.id"
                        (click)="equipReward(item)"
                      >
                        {{ equippingId() === item.id ? 'Equipando...' : 'Equipar' }}
                      </button>
                    }
                  </div>
                </div>
              </article>
            }
          </section>
        }
      </div>
    </div>
  `,
  styleUrl: './rewards-page.component.scss',
})
export class RewardsPageComponent implements OnInit {
  readonly progression = inject(ProgressionService);
  private readonly profileSvc = inject(ProfileService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly categoryFilter = signal<CategoryFilter>('all');
  readonly statusFilter = signal<StatusFilter>('all');
  readonly equippingId = signal<string | null>(null);

  readonly categories: ReadonlyArray<{ id: CategoryFilter; label: string; accent?: string }> = [
    { id: 'all', label: 'Todos' },
    { id: 'rank', label: 'Rangos' },
    { id: 'milestone', label: 'Hitos' },
    { id: 'militar', label: 'Militar', accent: COSMETIC_COLLECTIONS.militar.accentColor },
    { id: 'neon', label: 'Neón', accent: COSMETIC_COLLECTIONS.neon.accentColor },
    { id: 'fantasia', label: 'Fantasía', accent: COSMETIC_COLLECTIONS.fantasia.accentColor },
    { id: 'legacy', label: 'Legado', accent: '#FBBF24' },
  ];

  readonly allRewards = computed(() => this.progression.getAllRewards());

  readonly unlockedCount = computed(
    () => this.allRewards().filter((r) => r.unlocked).length
  );

  readonly lockedCount = computed(
    () => this.allRewards().filter((r) => !r.unlocked).length
  );

  readonly unlockedPct = computed(() => {
    const total = this.allRewards().length;
    if (total === 0) return 0;
    return Math.round((this.unlockedCount() / total) * 100);
  });

  readonly filteredRewards = computed(() => {
    const cat = this.categoryFilter();
    const status = this.statusFilter();

    return this.allRewards().filter((item) => {
      if (status === 'unlocked' && !item.unlocked) return false;
      if (status === 'locked' && item.unlocked) return false;

      if (cat === 'rank') return item.sourceType === 'rank';
      if (cat === 'milestone') return item.sourceType === 'milestone';
      if (cat === 'legacy') return item.isLegacy;
      if (cat === 'militar' || cat === 'neon' || cat === 'fantasia') {
        return item.collectionId === cat;
      }
      return true;
    });
  });

  readonly initials = computed(() => {
    const name = this.profileSvc.profile()?.full_name ?? this.auth.profile()?.fullName ?? 'Atleta';
    const parts = name.split(' ').filter(Boolean);
    return parts.map((w) => w[0]).join('').toUpperCase().slice(0, 2) || 'AT';
  });

  async ngOnInit(): Promise<void> {
    await Promise.all([this.profileSvc.load(), this.progression.load()]);
  }

  async equipReward(item: RewardCatalogEntry): Promise<void> {
    if (!item.unlocked || item.equipped || this.equippingId()) return;
    this.equippingId.set(item.id);
    try {
      const result = await this.progression.equipSingleReward(item);
      if (result.queuedOffline) {
        this.toast.info(
          'Cambios en cola offline',
          `${item.name} se aplicará automáticamente al recuperar la conexión.`
        );
      } else {
        await this.profileSvc.load();
        this.toast.success('Recompensa equipada', `${item.name} ya está activo en tu perfil.`);
      }
    } catch (err: any) {
      this.toast.error('No se pudo equipar', err?.message || 'Error al actualizar el perfil.');
    } finally {
      this.equippingId.set(null);
    }
  }

  slotLabel(slot: RewardCatalogEntry['slot']): string {
    return SLOT_LABELS[slot];
  }

  rarityLabel(rarity: RewardCatalogEntry['rarity']): string {
    return COSMETIC_RARITY_LABELS[rarity];
  }

  colorGradient(id: string | null): string {
    return resolveColorVisual(id).gradient;
  }

  textureClass(id: string | null): string {
    return resolveTextureClass(id);
  }

  frameClass(id: string): string {
    return resolveFrameVisual(id).cssClass;
  }

  bannerBackground(id: string): string {
    return resolveBannerVisual(id)?.background ?? resolveColorVisual(id).gradient;
  }

  bannerClass(id: string): string {
    return resolveBannerVisual(id)?.cssClass ?? '';
  }

  collectionName(id: RewardCatalogEntry['collectionId']): string | null {
    return id ? COSMETIC_COLLECTIONS[id].name : null;
  }

  collectionAccent(id: RewardCatalogEntry['collectionId']): string | null {
    return id ? COSMETIC_COLLECTIONS[id].accentColor : null;
  }
}
