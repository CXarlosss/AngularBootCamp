import {
  Component,
  ChangeDetectionStrategy,
  OnInit,
  inject,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { RankService } from '../../../../core/services/rank.service';
import {
  EditorCosmeticItem,
  EditorTab,
  ProgressionService,
} from '../../../../core/services/progression.service';
import { ProfileService } from '../profile.service';
import { ProfileBannerComponent } from '../profile-banner/profile-banner.component';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';
import { ToastService } from '../../../../shared/services/toast/toast.service';
import {
  COSMETIC_RARITY_LABELS,
  resolveBannerVisual,
  resolveColorVisual,
  resolveFrameVisual,
  resolveTextureClass,
} from '../../../../core/progression/cosmetic-visuals';
import { COSMETIC_COLLECTIONS } from '../../../../core/progression/progression.catalog';

interface TabDef {
  id: EditorTab;
  label: string;
}

@Component({
  selector: 'app-banner-selector',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ProfileBannerComponent, FcIconComponent],
  template: `
    <div class="editor-screen">
      <!-- Header compacto -->
      <header class="editor-header">
        <button
          type="button"
          class="back-btn"
          (click)="goBack()"
          aria-label="Volver al perfil"
        >
          <fc-icon name="arrow-left" [size]="20" aria-hidden="true"></fc-icon>
        </button>

        <div class="header-titles">
          <h1 class="font-display">Editor</h1>
          <p class="header-sub">Personaliza color, textura, marco y banner</p>
        </div>

        @if (progression.isCoach()) {
          <span class="status-tag coach font-display">Coach</span>
        } @else if (progression.isOfflineSnapshot()) {
          <span class="status-tag offline font-display">Offline</span>
        }
      </header>

      <!-- Vista previa fija arriba -->
      <section class="sticky-preview" aria-label="Vista previa en vivo del perfil">
        <div class="sticky-preview-inner">
          <app-profile-banner
            [class.preview-flash]="previewFlash()"
            size="md"
            [name]="profileName()"
            [initials]="initials()"
            [rankName]="rankSvc.fullRank()?.rank?.name ?? 'Recluta'"
            [rankEmoji]="rankSvc.fullRank()?.rank?.symbol ?? '★'"
            [divLabel]="rankSvc.fullRank()?.divLabel ?? ''"
            [xpTotal]="rankSvc.athleteRank()?.xpTotal ?? 0"
            [bannerColor]="selectedColor()"
            [bannerPattern]="selectedTexture()"
            [bannerPreset]="selectedBanner()"
            [equippedFrame]="selectedFrame()"
            [equippedTitle]="progression.equipped().title"
          />

          @if (lockedSelectionNotice(); as lockedMsg) {
            <div class="preview-chip is-locked" role="status">
              <fc-icon name="lock" [size]="13" aria-hidden="true"></fc-icon>
              <span>Vista previa bloqueada · {{ lockedMsg }}</span>
            </div>
          } @else if (isDirty()) {
            <div class="preview-chip is-dirty" role="status">
              <span class="chip-dot" aria-hidden="true"></span>
              <span>Cambios listos para guardar y equipar</span>
            </div>
          }
        </div>
      </section>

      <!-- Pestañas Color / Textura / Marco / Banner -->
      <nav class="editor-tabs-wrap" aria-label="Categorías del editor">
        <div class="editor-tabs" role="tablist">
          @for (tab of tabs; track tab.id; let idx = $index) {
            <button
              type="button"
              role="tab"
              [id]="'editor-tab-' + tab.id"
              class="tab-btn font-display"
              [class.active]="activeTab() === tab.id"
              [attr.aria-selected]="activeTab() === tab.id ? 'true' : 'false'"
              [attr.tabindex]="activeTab() === tab.id ? 0 : -1"
              (click)="activeTab.set(tab.id)"
              (keydown)="onTabKeydown($event, idx)"
            >
              <span>{{ tab.label }}</span>
              <span class="tab-count tabular-nums">{{ tabCountLabel(tab.id) }}</span>
            </button>
          }
        </div>
      </nav>

      <!-- Rejilla de 2 columnas separada en «Tus rangos» y «Legado» -->
      <section
        class="editor-grid-wrap"
        role="tabpanel"
        [attr.aria-labelledby]="'editor-tab-' + activeTab()"
      >
        <div class="cosmetic-section" aria-labelledby="section-heading-ranks">
          <div class="section-group-header">
            <h2 id="section-heading-ranks" class="section-group-title font-display">Tus rangos</h2>
            <span class="section-group-count font-display tabular-nums">
              {{ tabCountLabel(activeTab()) }}
            </span>
          </div>

          <div class="cosmetic-grid">
            @for (item of rankItems(); track item.id) {
              <ng-container *ngTemplateOutlet="cosmeticCardTpl; context: { $implicit: item }" />
            }
          </div>
        </div>

        @if (legacyItems().length > 0) {
          <div class="cosmetic-section legacy-section" aria-labelledby="section-heading-legacy">
            <div class="section-group-header">
              <h2 id="section-heading-legacy" class="section-group-title font-display">Legado</h2>
              <span class="section-group-count legacy-count font-display tabular-nums">
                {{ legacyItems().length }}
              </span>
            </div>

            <div class="cosmetic-grid">
              @for (item of legacyItems(); track item.id) {
                <ng-container *ngTemplateOutlet="cosmeticCardTpl; context: { $implicit: item }" />
              }
            </div>
          </div>
        }

        <ng-template #cosmeticCardTpl let-item>
          <button
            type="button"
            class="cosmetic-card"
            [class.is-selected]="isItemSelected(item)"
            [class.is-equipped]="isItemEquipped(item)"
            [class.is-preview]="isItemPreview(item)"
            [class.is-locked]="!item.unlocked"
            [attr.aria-pressed]="isItemSelected(item) ? 'true' : 'false'"
            (click)="selectItem(item)"
          >
            <!-- Miniatura visual CSS/SVG por slot -->
            <div
              class="card-thumb"
              [class.is-frame-thumb]="item.slot === 'frame'"
              aria-hidden="true"
            >
              @switch (item.slot) {
                @case ('color') {
                  <div class="thumb-swatch" [style.background]="colorGradient(item.id)"></div>
                }
                @case ('texture') {
                  <div
                    class="thumb-swatch thumb-texture"
                    [style.background]="colorGradient(selectedColor())"
                  >
                    @if (!item.isClearOption) {
                      <div class="thumb-tex-layer" [class]="textureClass(item.id)"></div>
                    }
                  </div>
                }
                @case ('frame') {
                  <div class="thumb-frame-stage">
                    <div
                      class="avatar-frame-wrapper frame-lg"
                      [class]="frameClass(item.id)"
                    >
                      <div class="thumb-avatar-circle font-display">{{ initials() }}</div>
                    </div>
                  </div>
                }
                @case ('banner') {
                  @if (item.isClearOption) {
                    <div
                      class="thumb-swatch thumb-banner"
                      [style.background]="colorGradient(selectedColor())"
                    >
                      @if (selectedTexture()) {
                        <div class="thumb-tex-layer" [class]="textureClass(selectedTexture())"></div>
                      }
                    </div>
                  } @else {
                    <div
                      class="thumb-swatch thumb-banner"
                      [class]="bannerClass(item.id)"
                      [style.background]="bannerBackground(item.id)"
                    ></div>
                  }
                }
              }

              @if (!item.unlocked) {
                <span class="thumb-badge lock">
                  <fc-icon name="lock" [size]="13"></fc-icon>
                </span>
              } @else if (isItemEquipped(item)) {
                <span class="thumb-badge check">
                  <fc-icon name="check" [size]="13"></fc-icon>
                </span>
              } @else if (isItemPreview(item)) {
                <span class="thumb-badge preview">
                  <fc-icon name="eye" [size]="13"></fc-icon>
                </span>
              }
            </div>

            <!-- Identidad del cosmético -->
            <div class="card-meta">
              <div class="card-name-row">
                <span class="card-name font-display">{{ item.name }}</span>
              </div>

              <div class="card-pills">
                @if (item.isLegacy) {
                  <span class="meta-pill legacy">Legado</span>
                } @else if (!item.isClearOption) {
                  <span class="meta-pill" [class]="'meta-pill fc-rarity-' + item.rarity">
                    {{ rarityLabel(item.rarity) }}
                  </span>
                }

                @if (collectionName(item.collectionId); as colName) {
                  <span
                    class="meta-pill collection"
                    [style.border-color]="collectionAccent(item.collectionId)"
                  >
                    {{ colName }}
                  </span>
                }
              </div>

              @if (!item.unlocked) {
                @if (isItemPreview(item)) {
                  <p class="card-state preview">
                    <fc-icon name="eye" [size]="12" aria-hidden="true"></fc-icon>
                    <span>Vista previa</span>
                  </p>
                }
                <p class="card-req">
                  <fc-icon name="lock" [size]="11" aria-hidden="true"></fc-icon>
                  <span>{{ item.requirementLabel }}</span>
                </p>
              } @else if (isItemEquipped(item)) {
                <p class="card-state equipped">
                  <fc-icon name="check" [size]="12" aria-hidden="true"></fc-icon>
                  <span>Equipado</span>
                </p>
              } @else if (isItemPreview(item)) {
                <p class="card-state preview">
                  <fc-icon name="eye" [size]="12" aria-hidden="true"></fc-icon>
                  <span>Vista previa</span>
                </p>
              }
            </div>
          </button>
        </ng-template>
      </section>

      <!-- Barra fija inferior con botón único «Guardar y equipar» -->
      <div class="editor-footer">
        <div class="editor-footer-inner">
          <button
            type="button"
            class="save-equip-btn font-display"
            [disabled]="!canSave()"
            (click)="saveAndEquip()"
          >
            @if (saving()) {
              Guardando...
            } @else {
              Guardar y equipar
            }
          </button>
        </div>
      </div>
    </div>
  `,
  styleUrl: './banner-selector.component.scss',
})
export class BannerSelectorComponent implements OnInit {
  readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute, { optional: true });
  readonly auth = inject(AuthService);
  readonly rankSvc = inject(RankService);
  readonly progression = inject(ProgressionService);
  readonly profileSvc = inject(ProfileService);
  private readonly toast = inject(ToastService);

  readonly tabs: readonly TabDef[] = [
    { id: 'color', label: 'Color' },
    { id: 'texture', label: 'Textura' },
    { id: 'frame', label: 'Marco' },
    { id: 'banner', label: 'Banner' },
  ];

  readonly activeTab = signal<EditorTab>('color');
  readonly selectedColor = signal<string>('color_gris_acero');
  readonly selectedTexture = signal<string | null>(null);
  readonly selectedFrame = signal<string>('none');
  readonly selectedBanner = signal<string | null>(null);

  readonly saving = signal<boolean>(false);
  readonly previewFlash = signal<boolean>(false);

  readonly profileName = computed(
    () => this.profileSvc.profile()?.full_name ?? this.auth.profile()?.fullName ?? 'Atleta'
  );

  readonly initials = computed(() => {
    const parts = this.profileName().split(' ').filter(Boolean);
    return parts.map((w) => w[0]).join('').toUpperCase().slice(0, 2) || 'AT';
  });

  readonly activeItems = computed<EditorCosmeticItem[]>(() =>
    this.progression.getItemsForTab(this.activeTab())
  );

  readonly rankItems = computed<EditorCosmeticItem[]>(() =>
    this.activeItems().filter((i) => !i.isLegacy)
  );

  readonly legacyItems = computed<EditorCosmeticItem[]>(() =>
    this.activeItems().filter((i) => i.isLegacy)
  );

  readonly isDirty = computed(() => {
    const eq = this.progression.equipped();
    return (
      this.selectedColor() !== eq.color ||
      (this.selectedTexture() ?? null) !== (eq.texture ?? null) ||
      this.selectedFrame() !== (eq.frame || 'none') ||
      (this.selectedBanner() ?? null) !== (eq.banner ?? null)
    );
  });

  readonly lockedSelectionNotice = computed<string | null>(() => {
    if (this.progression.isCoach()) return null;

    const checks: Array<{ id: string | null; tab: EditorTab }> = [
      { id: this.selectedColor(), tab: 'color' },
      { id: this.selectedTexture(), tab: 'texture' },
      { id: this.selectedFrame(), tab: 'frame' },
      { id: this.selectedBanner(), tab: 'banner' },
    ];

    for (const c of checks) {
      if (c.id && c.id !== 'none' && !this.progression.isUnlocked(c.id)) {
        const match = this.progression.getItemsForTab(c.tab).find((i) => i.id === c.id);
        return match ? `Requiere: ${match.requirementLabel}` : 'Requiere desbloqueo';
      }
    }
    return null;
  });

  readonly canSave = computed(
    () => this.isDirty() && this.lockedSelectionNotice() === null && !this.saving()
  );

  async ngOnInit(): Promise<void> {
    const requestedTab = this.route?.snapshot?.queryParamMap?.get('tab');
    if (
      requestedTab === 'color' ||
      requestedTab === 'texture' ||
      requestedTab === 'frame' ||
      requestedTab === 'banner'
    ) {
      this.activeTab.set(requestedTab);
    }

    await Promise.all([this.profileSvc.load(), this.progression.load()]);
    this.syncSelectionFromEquipped();
  }

  private syncSelectionFromEquipped(): void {
    const eq = this.progression.equipped();
    this.selectedColor.set(eq.color || 'color_gris_acero');
    this.selectedTexture.set(eq.texture ?? null);
    this.selectedFrame.set(eq.frame || 'none');
    this.selectedBanner.set(eq.banner ?? null);
  }

  selectItem(item: EditorCosmeticItem): void {
    switch (item.slot) {
      case 'color':
        this.selectedColor.set(item.id);
        // Al elegir un color personalizado, mostrar combinación Color + Textura
        this.selectedBanner.set(null);
        break;
      case 'texture':
        this.selectedTexture.set(item.isClearOption ? null : item.id);
        this.selectedBanner.set(null);
        break;
      case 'frame':
        this.selectedFrame.set(item.isClearOption ? 'none' : item.id);
        break;
      case 'banner':
        this.selectedBanner.set(item.isClearOption ? null : item.id);
        break;
    }
    this.triggerPreviewFlash();
  }

  isItemSelected(item: EditorCosmeticItem): boolean {
    switch (item.slot) {
      case 'color':
        return this.selectedColor() === item.id;
      case 'texture':
        return item.isClearOption ? this.selectedTexture() === null : this.selectedTexture() === item.id;
      case 'frame':
        return item.isClearOption ? this.selectedFrame() === 'none' : this.selectedFrame() === item.id;
      case 'banner':
        return item.isClearOption ? this.selectedBanner() === null : this.selectedBanner() === item.id;
    }
  }

  isItemEquipped(item: EditorCosmeticItem): boolean {
    const eq = this.progression.equipped();
    switch (item.slot) {
      case 'color':
        return eq.color === item.id;
      case 'texture':
        return item.isClearOption ? eq.texture === null : eq.texture === item.id;
      case 'frame':
        return item.isClearOption ? (eq.frame || 'none') === 'none' : eq.frame === item.id;
      case 'banner':
        return item.isClearOption ? eq.banner === null : eq.banner === item.id;
    }
  }

  isItemPreview(item: EditorCosmeticItem): boolean {
    return this.isItemSelected(item) && !this.isItemEquipped(item);
  }

  tabCountLabel(tab: EditorTab): string {
    const list = this.progression
      .getItemsForTab(tab)
      .filter((i) => !i.isClearOption && !i.isLegacy);
    const unlocked = list.filter((i) => i.unlocked).length;
    return `${unlocked}/${list.length}`;
  }

  onTabKeydown(event: KeyboardEvent, index: number): void {
    let next = -1;
    if (event.key === 'ArrowRight') next = (index + 1) % this.tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + this.tabs.length) % this.tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = this.tabs.length - 1;
    if (next === -1) return;

    event.preventDefault();
    const target = this.tabs[next];
    this.activeTab.set(target.id);
    document.getElementById(`editor-tab-${target.id}`)?.focus();
  }

  async saveAndEquip(): Promise<void> {
    if (!this.canSave()) return;
    this.saving.set(true);

    try {
      const result = await this.progression.equipCosmetics({
        color: this.selectedColor(),
        texture: this.selectedTexture(),
        frame: this.selectedFrame(),
        banner: this.selectedBanner(),
      });
      if (result.queuedOffline) {
        this.toast.info(
          'Cambios en cola offline',
          'Se aplicarán automáticamente al recuperar la conexión.'
        );
      } else {
        await this.profileSvc.load();
        this.toast.success('Estilo guardado', 'Tu perfil se ha actualizado correctamente.');
      }
    } catch (err: any) {
      this.toast.error('No se pudo guardar', err?.message || 'Comprueba que todos los elementos estén desbloqueados.');
    } finally {
      this.saving.set(false);
    }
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

  rarityLabel(rarity: EditorCosmeticItem['rarity']): string {
    return COSMETIC_RARITY_LABELS[rarity];
  }

  collectionName(collectionId: EditorCosmeticItem['collectionId']): string | null {
    return collectionId ? COSMETIC_COLLECTIONS[collectionId].name : null;
  }

  collectionAccent(collectionId: EditorCosmeticItem['collectionId']): string | null {
    return collectionId ? COSMETIC_COLLECTIONS[collectionId].accentColor : null;
  }

  goBack(): void {
    void this.router.navigate([this.progression.isCoach() ? '/coach/dashboard' : '/client/profile']);
  }

  private triggerPreviewFlash(): void {
    this.previewFlash.set(false);
    requestAnimationFrame(() => {
      this.previewFlash.set(true);
      setTimeout(() => this.previewFlash.set(false), 320);
    });
  }
}
