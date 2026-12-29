// src/app/shared/components/unlock-celebration/unlock-celebration.component.ts

import {
  Component,
  DestroyRef,
  ElementRef,
  ViewChild,
  inject,
  effect,
  signal,
  computed,
  HostListener,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';
import {
  UnlockCelebrationService,
  UnlockItem,
} from '../../services/unlock-celebration/unlock-celebration.service';
import { ProgressionService } from '../../../core/services/progression.service';
import { ProfileService } from '../../../features/client/profile/profile.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../services/toast/toast.service';
import { FcIconComponent } from '../icon/fc-icon.component';
import { HexEmblemComponent } from '../hex-emblem/hex-emblem.component';
import { PROGRESSION_RANKS } from '../../../core/progression/progression.catalog';
import {
  CosmeticRarity,
  CosmeticSlot,
  RankTierDef,
} from '../../../core/progression/progression.models';
import {
  COSMETIC_RARITY_LABELS,
  resolveBannerVisual,
  resolveColorVisual,
  resolveFrameVisual,
  resolveTextureClass,
} from '../../../core/progression/cosmetic-visuals';

const SLOT_LABELS: Record<CosmeticSlot, string> = {
  color: 'Color',
  texture: 'Textura',
  frame: 'Marco',
  banner: 'Banner',
  title: 'Título',
};

@Component({
  selector: 'app-unlock-celebration',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcIconComponent, HexEmblemComponent],
  template: `
    @if (svc.activeUnlock(); as item) {
      <div class="uc-overlay">
        <button
          type="button"
          class="uc-backdrop-btn"
          [disabled]="equipping()"
          (click)="continueAndClose()"
          aria-label="Cerrar ventana"
        ></button>

        <div
          #modalEl
          class="uc-modal"
          [class.is-migration]="item.kind === 'migration_summary'"
          [style.--modal-accent]="activeRank().color"
          role="dialog"
          aria-modal="true"
          aria-labelledby="uc-title"
          aria-describedby="uc-desc"
          (keydown.tab)="trapFocus($event)"
        >
          <!-- Barra superior: toggle de rayos opcionales + botón cerrar -->
          <div class="uc-top-bar">
            @if (!prefersReducedMotion()) {
              <button
                type="button"
                class="uc-rays-toggle"
                [class.active]="raysActive()"
                [attr.aria-pressed]="raysActive() ? 'true' : 'false'"
                (click)="svc.toggleRays()"
              >
                <fc-icon name="sparkles" [size]="13" aria-hidden="true"></fc-icon>
                <span>Rayos: {{ raysActive() ? 'Sí' : 'No' }}</span>
              </button>
            } @else {
              <span class="uc-reduced-pill" role="note">Movimiento reducido</span>
            }

            <button
              type="button"
              class="uc-close-btn"
              [disabled]="equipping()"
              (click)="continueAndClose()"
              aria-label="Cerrar modal"
            >
              <fc-icon name="x" [size]="18" aria-hidden="true"></fc-icon>
            </button>
          </div>

          <!-- Escenario central: rayos giratorios opcionales + emblema hexagonal brillante -->
          <div class="uc-stage" aria-hidden="true">
            @if (raysActive()) {
              <div class="uc-rays"></div>
            }
            <div class="uc-emblem-glow"></div>
            <fc-hex-emblem
              [rank]="activeRank()"
              size="lg"
              [shine]="!prefersReducedMotion()"
              [floating]="!prefersReducedMotion()"
              [divisionLabel]="item.divLabel ?? null"
            />
          </div>

          <!-- Cabecera de Ascenso o Resumen de migración -->
          <div class="uc-heading">
            <span class="uc-eyebrow font-display">
              @if (item.kind === 'migration_summary') {
                Nuevo sistema de progresión
              } @else {
                ¡Ascenso!
              }
            </span>
            <h2 class="uc-title font-display" id="uc-title">
              {{ item.rankLabel || item.name }}
            </h2>
            @if (item.xpTotal !== undefined) {
              <span class="uc-xp-pill font-display tabular-nums">
                {{ item.xpTotal | number }} XP
              </span>
            }
            <p class="uc-desc" id="uc-desc">
              {{ item.description || 'Has desbloqueado una nueva recompensa permanente.' }}
            </p>
          </div>

          <!-- MODO A: Modal resumen único de migración (sin cascada) -->
          @if (item.kind === 'migration_summary') {
            <div class="uc-migration-box" aria-label="Resumen de recompensas desbloqueadas">
              <div class="uc-migration-head">
                <span class="uc-migration-count font-display tabular-nums">
                  {{ (item.migrationRewards?.length ?? 0) }} recompensas desbloqueadas
                </span>
                <span class="uc-legacy-tag font-display">Legado intacto</span>
              </div>

              <ul class="uc-migration-list">
                @for (rew of item.migrationRewards ?? []; track rew.id) {
                  <li class="uc-migration-item">
                    <span class="uc-mini-swatch" aria-hidden="true">
                      @switch (rew.slot) {
                        @case ('color') {
                          <span class="swatch-fill" [style.background]="colorGradient(rew.id)"></span>
                        }
                        @case ('texture') {
                          <span class="swatch-fill" [style.background]="colorGradient(progression.equipped().color)">
                            <span class="swatch-tex" [class]="textureClass(rew.id)"></span>
                          </span>
                        }
                        @case ('frame') {
                          <span class="swatch-frame" [style.border-color]="activeRank().color"></span>
                        }
                        @case ('banner') {
                          <span
                            class="swatch-fill thumb-banner"
                            [class]="bannerClass(rew.id)"
                            [style.background]="bannerBackground(rew.id)"
                          ></span>
                        }
                        @case ('title') {
                          <span class="swatch-title font-display">♛</span>
                        }
                      }
                    </span>
                    <span class="uc-mig-info">
                      <span class="uc-mig-name font-display">{{ rew.name }}</span>
                      <span class="uc-mig-slot">{{ slotLabel(rew.slot) }} · {{ rarityLabel(rew.rarity) }}</span>
                    </span>
                  </li>
                }
              </ul>
            </div>

            <div class="uc-actions">
              <button
                #primaryBtn
                type="button"
                class="uc-btn-primary font-display"
                (click)="goToEditorFromMigration()"
              >
                <fc-icon name="palette" [size]="18" aria-hidden="true"></fc-icon>
                <span>Ir al Editor</span>
              </button>
              <button
                #continueBtn
                type="button"
                class="uc-btn-ghost font-display"
                (click)="continueAndClose()"
              >
                Continuar
              </button>
            </div>
          } @else {
            <!-- MODO B: Modal de Ascenso con recompensa destacada -->
            @if (item.primaryReward; as reward) {
              <div class="uc-reward-card">
                <div class="uc-reward-preview" aria-hidden="true">
                  @switch (reward.slot) {
                    @case ('color') {
                      <div class="rew-fill" [style.background]="colorGradient(reward.id)"></div>
                    }
                    @case ('texture') {
                      <div class="rew-fill" [style.background]="colorGradient(progression.equipped().color)">
                        <div class="rew-tex" [class]="textureClass(reward.id)"></div>
                      </div>
                    }
                    @case ('frame') {
                      <div class="rew-frame-stage">
                        <div class="avatar-frame-wrapper" [class]="frameClass(reward.id)">
                          <div class="rew-avatar-circle font-display">{{ initials() }}</div>
                        </div>
                      </div>
                    }
                    @case ('banner') {
                      <div
                        class="rew-fill thumb-banner"
                        [class]="bannerClass(reward.id)"
                        [style.background]="bannerBackground(reward.id)"
                      ></div>
                    }
                    @case ('title') {
                      <div class="rew-title-stage">
                        <span class="rew-title-badge font-display">♛ {{ reward.name }}</span>
                      </div>
                    }
                  }
                </div>

                <div class="uc-reward-meta">
                  <div class="uc-reward-badges">
                    <span class="uc-slot-pill font-display">{{ slotLabel(reward.slot) }}</span>
                    <span class="uc-rarity-pill" [class]="'uc-rarity-pill uc-rarity-' + reward.rarity">
                      {{ rarityLabel(reward.rarity) }}
                    </span>
                  </div>
                  <h3 class="uc-reward-name font-display">{{ reward.name }}</h3>
                  <p class="uc-reward-req">{{ reward.requirementLabel }}</p>
                </div>
              </div>
            }

            @if ((item.extraRewards?.length ?? 0) > 0) {
              <div class="uc-extras">
                <span class="uc-extras-lbl font-display">
                  +{{ item.extraRewards!.length }} desbloqueo(s) adicionales:
                </span>
                <div class="uc-extras-chips">
                  @for (extra of item.extraRewards!; track extra.id) {
                    <span class="uc-extra-chip">{{ extra.name }}</span>
                  }
                </div>
              </div>
            }

            @if (equipError(); as errMsg) {
              <div class="uc-error-box" role="alert">
                <fc-icon name="alert-triangle" [size]="15" aria-hidden="true"></fc-icon>
                <span>{{ errMsg }}</span>
              </div>
            }

            <div class="uc-actions">
              @if (item.primaryReward) {
                <button
                  #primaryBtn
                  type="button"
                  class="uc-btn-primary font-display"
                  [disabled]="equipping()"
                  (click)="equipNow()"
                >
                  <fc-icon name="palette" [size]="18" aria-hidden="true"></fc-icon>
                  <span>{{ equipping() ? 'Guardando en servidor...' : 'Equipar ahora' }}</span>
                </button>
              }

              <button
                #continueBtn
                type="button"
                [class]="item.primaryReward ? 'uc-btn-ghost font-display' : 'uc-btn-primary font-display'"
                [disabled]="equipping()"
                (click)="continueAndClose()"
              >
                Continuar
              </button>
            </div>
          }
        </div>
      </div>
    }
  `,
  styleUrl: './unlock-celebration.component.scss',
})
export class UnlockCelebrationComponent {
  @ViewChild('modalEl') modalRef!: ElementRef<HTMLElement>;
  @ViewChild('primaryBtn') primaryBtnRef?: ElementRef<HTMLButtonElement>;
  @ViewChild('continueBtn') continueBtnRef?: ElementRef<HTMLButtonElement>;

  readonly svc = inject(UnlockCelebrationService);
  readonly progression = inject(ProgressionService);
  private readonly profileSvc = inject(ProfileService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly equipping = signal<boolean>(false);
  readonly equipError = signal<string | null>(null);
  readonly prefersReducedMotion = signal<boolean>(this.detectReducedMotion());

  readonly raysActive = computed<boolean>(
    () => !this.prefersReducedMotion() && this.svc.raysEnabled()
  );

  readonly activeRank = computed<RankTierDef>(() => {
    const id = this.svc.activeUnlock()?.rankId;
    return PROGRESSION_RANKS.find((r) => r.id === id) ?? PROGRESSION_RANKS[0];
  });

  readonly initials = computed<string>(() => {
    const name = this.profileSvc.profile()?.full_name ?? this.auth.profile()?.fullName ?? 'Atleta';
    const parts = name.split(' ').filter(Boolean);
    return parts.map((w) => w[0]).join('').toUpperCase().slice(0, 2) || 'AT';
  });

  private wasOpen = false;
  private closedByNavigation = false;
  private queuedAcrossNavigation: UnlockItem | null = null;

  constructor() {
    this.listenReducedMotion();

    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationStart || e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        if (event instanceof NavigationStart) {
          const active = this.svc.activeUnlock();
          if (active) {
            this.closedByNavigation = true;
            if (event.navigationTrigger === 'imperative') {
              this.queuedAcrossNavigation = active;
            } else {
              this.queuedAcrossNavigation = null;
            }
            this.svc.deferUntilNextVisit();
          }
        } else if (event instanceof NavigationEnd && this.queuedAcrossNavigation) {
          const queued = this.queuedAcrossNavigation;
          this.queuedAcrossNavigation = null;
          setTimeout(() => {
            if (!this.svc.activeUnlock()) {
              this.svc.celebrate(queued, null);
            }
          }, 0);
        }
      });

    effect(() => {
      const current = this.svc.activeUnlock();
      if (current) {
        this.wasOpen = true;
        this.closedByNavigation = false;
        this.equipError.set(null);
        this.equipping.set(false);
        setTimeout(() => {
          (this.primaryBtnRef?.nativeElement ?? this.continueBtnRef?.nativeElement)?.focus();
        }, 40);
      } else if (this.wasOpen) {
        this.wasOpen = false;
        const trigger = this.svc.consumeTrigger();
        const skipRestore = this.closedByNavigation;
        this.closedByNavigation = false;
        if (!skipRestore && trigger) {
          requestAnimationFrame(() => {
            if (trigger.isConnected) {
              trigger.focus();
            }
          });
        }
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.svc.activeUnlock() && !this.equipping()) {
      void this.continueAndClose();
    }
  }

  trapFocus(event: Event): void {
    const kbEvent = event as KeyboardEvent;
    const modal = this.modalRef?.nativeElement;
    if (!modal) return;
    const focusables = Array.from(
      modal.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      )
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (kbEvent.shiftKey && document.activeElement === first) {
      kbEvent.preventDefault();
      last.focus();
    } else if (!kbEvent.shiftKey && document.activeElement === last) {
      kbEvent.preventDefault();
      first.focus();
    }
  }

  /**
   * «Equipar ahora»: SOLO confirma y cierra si el servidor persiste vía equip_cosmetics.
   * Si hay error, falta sprint17a o no hay conexión, mantiene el modal abierto con aviso real.
   */
  async equipNow(): Promise<void> {
    const item = this.svc.activeUnlock();
    const reward = item?.primaryReward;
    if (!item || !reward || this.equipping()) return;

    this.equipping.set(true);
    this.equipError.set(null);

    try {
      const result = await this.progression.equipSingleReward(reward, {
        requireServerConfirmation: true,
      });

      if (result.queuedOffline) {
        this.equipError.set('No se pudo confirmar el guardado en el servidor.');
        return;
      }

      await this.progression.markUnlocksSeen(item.unseenIds ?? [reward.id], false);
      await this.profileSvc.load();
      this.toast.success('Recompensa equipada', `${reward.name} ya está activo en tu perfil.`);
      this.svc.dismiss();
    } catch (err: any) {
      const message =
        err?.message || 'No se pudo guardar en el servidor. Inténtalo de nuevo o pulsa Continuar.';
      this.equipError.set(message);
      this.toast.error('No se pudo equipar', message);
    } finally {
      this.equipping.set(false);
    }
  }

  async continueAndClose(): Promise<void> {
    const item = this.svc.activeUnlock();
    if (!item || this.equipping()) return;

    const isMigration = item.kind === 'migration_summary';
    const ids = isMigration ? null : (item.unseenIds ?? null);

    this.svc.dismiss();
    await this.progression.markUnlocksSeen(ids, isMigration);
  }

  async goToEditorFromMigration(): Promise<void> {
    const item = this.svc.activeUnlock();
    if (!item) return;

    this.svc.dismiss();
    await this.progression.markUnlocksSeen(null, true);
    await this.router.navigate(['/client/profile/banner']);
  }

  slotLabel(slot: CosmeticSlot): string {
    return SLOT_LABELS[slot];
  }

  rarityLabel(rarity: CosmeticRarity): string {
    return COSMETIC_RARITY_LABELS[rarity];
  }

  colorGradient(id: string): string {
    return resolveColorVisual(id).gradient;
  }

  textureClass(id: string): string {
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

  private detectReducedMotion(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private listenReducedMotion(): void {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => this.prefersReducedMotion.set(e.matches);
    mq.addEventListener?.('change', onChange);
    this.destroyRef.onDestroy(() => mq.removeEventListener?.('change', onChange));
  }
}
