import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ProfileService } from './profile.service';
import { InitialsPipe } from '../../../shared/pipes/initials.pipe';
import { RankService, DIVISIONS } from '../../../core/services/rank.service';
import { ProgressionService } from '../../../core/services/progression.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ProfileBannerComponent } from './profile-banner/profile-banner.component';
import { HexEmblemComponent } from '../../../shared/components/hex-emblem/hex-emblem.component';
import {
  ThemeService,
  ThemePreference,
  UI_THEMES,
} from '../../../core/services/theme.service';
import { FcCardComponent } from '../../../shared/components/card/fc-card.component';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'app-profile-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    InitialsPipe,
    RouterModule,
    ProfileBannerComponent,
    HexEmblemComponent,
    FcCardComponent,
    FcIconComponent,
  ],
  providers: [ProfileService],
  template: `
    <div class="client-dash">
      <header class="client-header">
        <a
          class="back-btn"
          [routerLink]="isCoach() ? '/coach/dashboard' : '/client/dashboard'"
          aria-label="Volver al inicio"
        >
          <fc-icon name="arrow-left" [size]="20" aria-hidden="true"></fc-icon>
        </a>
        <div class="header-titles">
          <h1 class="page-title font-display">Perfil</h1>
          <p class="header-sub">Identidad, progreso y personalización</p>
        </div>
        <a class="header-edit-btn font-display" routerLink="/client/profile/banner">
          <fc-icon name="palette" [size]="15" aria-hidden="true"></fc-icon>
          <span>Editor</span>
        </a>
      </header>

      <div class="profile-scroll">
        <!-- 1. Banner personalizado + Marco equipado + Título -->
        <section class="banner-wrap" aria-label="Banner de perfil">
          @if (profile(); as p) {
            <app-profile-banner
              size="lg"
              [name]="p.full_name"
              [initials]="p.full_name | initials"
              [rankName]="rankSvc.fullRank()?.rank?.name ?? 'Recluta'"
              [rankEmoji]="rankSvc.fullRank()?.rank?.symbol ?? '★'"
              [divLabel]="rankSvc.fullRank()?.divLabel ?? ''"
              [xpTotal]="rankSvc.athleteRank()?.xpTotal ?? 0"
              [goal]="profileSvc.goalLabel(p.goal)"
              [goalEmoji]="profileSvc.goalEmoji(p.goal)"
              [bannerColor]="equippedBannerColor()"
              [bannerPattern]="equippedBannerTexture()"
              [bannerPreset]="progression.equipped().banner"
              [equippedFrame]="equippedFrameId()"
              [equippedTitle]="progression.equipped().title"
            />
          } @else {
            <div class="banner-skeleton" aria-hidden="true">
              <div class="banner-skeleton-avatar"></div>
              <div class="banner-skeleton-lines">
                <div class="banner-skeleton-title"></div>
                <div class="banner-skeleton-pill"></div>
              </div>
            </div>
          }
        </section>

        <!-- 2. Emblema hexagonal + Progreso de rango -->
        @if (rankSvc.fullRank(); as fr) {
          <section
            class="rank-progress-card fc-diagonal-shine"
            [style.--rank-accent]="fr.rank.color"
            aria-label="Progreso de rango permanente"
          >
            <div class="rank-top">
              <fc-hex-emblem
                [rank]="fr.rank"
                size="md"
                [shine]="true"
                [divisionLabel]="fr.divLabel"
              />

              <div class="rank-info">
                <div class="rank-name-row">
                  <h2 class="rank-name font-display">{{ rankSvc.formatRankLabel(fr) }}</h2>
                  <span class="rank-xp-pill font-display tabular-nums">
                    {{ (rankSvc.athleteRank()?.xpTotal ?? 0) | number }} XP
                  </span>
                </div>
                <p class="rank-title">{{ fr.rank.title }}</p>

                @if (fr.hasDivisions && fr.division !== null) {
                  <div class="div-pips" aria-hidden="true">
                    @for (d of divisions; track d; let i = $index) {
                      <span
                        class="div-pip font-display"
                        [class.active]="i <= fr.division"
                        [class.current]="i === fr.division"
                      >
                        {{ d }}
                      </span>
                    }
                  </div>
                } @else {
                  <span class="legend-pill font-display">Sin divisiones · Cima</span>
                }
              </div>
            </div>

            <div class="xp-container">
              <div class="xp-header tabular-nums">
                <span class="xp-pct font-display">
                  @if (fr.divLabel) {
                    {{ safePct(fr.pct) }}% en Div. {{ fr.divLabel }}
                  } @else {
                    100% · Leyenda
                  }
                </span>
                @if (fr.nextLabel) {
                  <span class="xp-next-lbl">Faltan {{ fr.xpToNext | number }} XP para {{ fr.nextLabel }}</span>
                } @else {
                  <span class="xp-next-lbl">Rango máximo permanente</span>
                }
              </div>

              <div
                class="xp-bar-bg"
                role="progressbar"
                aria-label="Progreso al siguiente rango"
                aria-valuemin="0"
                aria-valuemax="100"
                [attr.aria-valuenow]="safePct(fr.pct)"
              >
                <div class="xp-bar-fill" [style.width.%]="safePct(fr.pct)"></div>
              </div>
            </div>

            <a class="rank-link-row" routerLink="/client/rank">
              <span>Ver carrera completa (8 rangos)</span>
              <fc-icon name="chevron-right" [size]="16" aria-hidden="true"></fc-icon>
            </a>
          </section>
        }

        <!-- 3. Liga de temporada y Reto semanal (honesto: sin datos inventados antes de Fase 5) -->
        <section class="season-grid" aria-label="Liga de temporada y reto semanal">
          <article class="season-card">
            <div class="season-card-head">
              <span class="season-icon league" aria-hidden="true">
                <fc-icon name="trophy" [size]="18"></fc-icon>
              </span>
              <span class="season-pill font-display">Próximamente</span>
            </div>
            <h3 class="season-title font-display">Liga de temporada</h3>
            <p class="season-copy">
              Temporadas de 8–12 semanas (Bronce a Élite) con marco exclusivo. Tu rango permanente nunca se reinicia.
            </p>
          </article>

          <article class="season-card">
            <div class="season-card-head">
              <span class="season-icon challenge" aria-hidden="true">
                <fc-icon name="flame" [size]="18"></fc-icon>
              </span>
              <span class="season-pill font-display">Próximamente</span>
            </div>
            <h3 class="season-title font-display">Reto semanal</h3>
            <p class="season-copy">
              Objetivos semanales validados en servidor para desbloquear colecciones Militar, Neón y Fantasía.
            </p>
          </article>
        </section>

        <!-- 4. Accesos directos: Recompensas, Editor y Marcos -->
        <h2 class="section-lbl font-display">Progresión y personalización</h2>

        <nav class="nav-cards" aria-label="Progresión y personalización">
          <a class="menu-item" routerLink="/client/rewards">
            <span class="menu-icon rewards" aria-hidden="true">
              <fc-icon name="award" [size]="20"></fc-icon>
            </span>
            <span class="menu-text">
              <span class="menu-title">Recompensas</span>
              <span class="menu-sub">{{ rewardsSummarySub() }}</span>
            </span>
            <fc-icon name="chevron-right" [size]="18" class="menu-arrow" aria-hidden="true"></fc-icon>
          </a>

          <a class="menu-item" routerLink="/client/profile/banner">
            <span class="menu-icon editor" aria-hidden="true">
              <fc-icon name="palette" [size]="20"></fc-icon>
            </span>
            <span class="menu-text">
              <span class="menu-title">Editor de perfil</span>
              <span class="menu-sub">Color, textura, marco y banner con vista previa</span>
            </span>
            <fc-icon name="chevron-right" [size]="18" class="menu-arrow" aria-hidden="true"></fc-icon>
          </a>

          <a class="menu-item" routerLink="/client/profile/frames">
            <span class="menu-icon frames" aria-hidden="true">
              <fc-icon name="shield" [size]="20"></fc-icon>
            </span>
            <span class="menu-text">
              <span class="menu-title">Marcos y Legado</span>
              <span class="menu-sub">Abre el Editor en la pestaña Marco sin perder ítems antiguos</span>
            </span>
            <fc-icon name="chevron-right" [size]="18" class="menu-arrow" aria-hidden="true"></fc-icon>
          </a>
        </nav>

        <!-- 5. Ajustes de App (Temas de interfaz + Modo claro/sistema/oscuro en Actual) -->
        <fc-card title="Ajustes de App" class="profile-card">
          <div class="settings-stack">
            <div class="glass-setting-item">
              <div class="setting-text">
                <span class="setting-title" id="ui-theme-label">Estilo de interfaz</span>
                <span class="setting-sub">
                  {{ activeUiThemeDescription() }}
                </span>
              </div>

              <div class="ui-theme-grid" role="group" aria-labelledby="ui-theme-label">
                @for (theme of uiThemes; track theme.id) {
                  <button
                    type="button"
                    class="ts-btn font-display"
                    [class.active]="themeService.uiTheme() === theme.id"
                    [disabled]="!theme.available"
                    [attr.aria-pressed]="themeService.uiTheme() === theme.id"
                    (click)="themeService.setUiTheme(theme.id)"
                  >
                    <span>{{ theme.label }}</span>
                    @if (!theme.available) {
                      <span class="soon-tag">Pronto</span>
                    }
                  </button>
                }
              </div>
            </div>

            @if (themeService.uiTheme() === 'actual') {
              <div class="glass-setting-item setting-divider">
                <div class="setting-text">
                  <span class="setting-title" id="theme-label">Tema visual</span>
                  <span class="setting-sub">
                    @if (themeService.preference() === 'dark') { Modo oscuro }
                    @else if (themeService.preference() === 'light') { Modo claro }
                    @else { Según el sistema }
                  </span>
                </div>

                <div class="theme-switcher" role="group" aria-labelledby="theme-label">
                  <button
                    type="button"
                    class="ts-btn"
                    [class.active]="themeService.preference() === 'light'"
                    [attr.aria-pressed]="themeService.preference() === 'light'"
                    (click)="themeService.setPreference('light')"
                  >
                    Claro
                  </button>
                  <button
                    type="button"
                    class="ts-btn"
                    [class.active]="themeService.preference() === 'system'"
                    [attr.aria-pressed]="themeService.preference() === 'system'"
                    (click)="themeService.setPreference('system')"
                  >
                    Sistema
                  </button>
                  <button
                    type="button"
                    class="ts-btn"
                    [class.active]="themeService.preference() === 'dark'"
                    [attr.aria-pressed]="themeService.preference() === 'dark'"
                    (click)="themeService.setPreference('dark')"
                  >
                    Oscuro
                  </button>
                </div>
              </div>
            } @else if (themeService.uiTheme() === 'dragon') {
              <div class="glass-setting-item setting-divider">
                <div class="setting-text">
                  <span class="setting-title" id="embers-label">Brasas flotantes</span>
                  <span class="setting-sub">Efecto opcional detrás del contenido (se desactiva con movimiento reducido)</span>
                </div>
                <button
                  type="button"
                  class="ts-btn"
                  [class.active]="themeService.dragonEmbers()"
                  [attr.aria-pressed]="themeService.dragonEmbers()"
                  aria-labelledby="embers-label"
                  (click)="themeService.toggleDragonEmbers()"
                >
                  {{ themeService.dragonEmbers() ? 'Activas' : 'Desactivadas' }}
                </button>
              </div>
            } @else {
              <p class="theme-palette-note">
                El tema <strong>{{ activeUiThemeLabel() }}</strong> usa su propia paleta. Cambia a <strong>Actual</strong> para usar Claro/Sistema/Oscuro.
              </p>
            }
          </div>
        </fc-card>

        <div class="logout-wrap">
          <button type="button" class="logout-btn" (click)="auth.logout()">
            <fc-icon name="log-out" [size]="18" aria-hidden="true"></fc-icon>
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </div>
  `,
  styleUrl: './profile-edit.component.scss',
})
export class ProfileEditComponent implements OnInit {
  auth = inject(AuthService);
  profileSvc = inject(ProfileService);
  rankSvc = inject(RankService);
  progression = inject(ProgressionService);
  themeService = inject(ThemeService);

  readonly divisions = DIVISIONS;
  readonly uiThemes = UI_THEMES;
  profile = this.profileSvc.profile;
  isCoach = signal(false);

  readonly activeUiThemeLabel = computed(() => {
    const id = this.themeService.uiTheme();
    return UI_THEMES.find((t) => t.id === id)?.label ?? 'Actual';
  });

  readonly activeUiThemeDescription = computed(() => {
    const id = this.themeService.uiTheme();
    return UI_THEMES.find((t) => t.id === id)?.description ?? '';
  });

  readonly equippedBannerColor = computed(
    () => this.progression.equipped().color || this.profile()?.banner_color || 'color_gris_acero'
  );

  readonly equippedBannerTexture = computed(
    () => this.progression.equipped().texture ?? this.profile()?.banner_pattern ?? null
  );

  readonly equippedFrameId = computed(
    () => this.progression.equipped().frame || this.profile()?.equipped_frame || 'none'
  );

  readonly rewardsSummarySub = computed(() => {
    if (this.progression.usingLegacyFallback()) {
      return 'Catálogo oficial y tus cosméticos «Legado»';
    }
    const all = this.progression.getAllRewards();
    const unlocked = all.filter((r) => r.unlocked).length;
    return `${unlocked} de ${all.length} desbloqueadas · requisitos y colecciones`;
  });

  async ngOnInit() {
    await Promise.all([this.profileSvc.load(), this.progression.load()]);

    const role = (this.auth as any).userRole?.() ?? this.auth.profile()?.role ?? 'client';
    this.isCoach.set(role === 'coach');
  }

  safePct(val: number | null | undefined): number {
    return typeof val === 'number' && Number.isFinite(val)
      ? Math.round(Math.min(100, Math.max(0, val)))
      : 0;
  }

  onThemeChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    const pref = select.value as ThemePreference;
    this.themeService.setPreference(pref);
  }
}
