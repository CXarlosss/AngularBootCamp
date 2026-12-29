import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ProfileService } from './profile.service';
import { AvatarFrameComponent } from '../../../shared/components/avatar-frame/avatar-frame.component';
import { InitialsPipe } from '../../../shared/pipes/initials.pipe';
import { RankService } from '../../../core/services/rank.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ProfileBannerComponent } from './profile-banner/profile-banner.component';
import {
  ThemeService,
  ThemePreference,
} from '../../../core/services/theme.service';
import { FcCardComponent } from '../../../shared/components/card/fc-card.component';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'app-profile-edit',
  standalone: true,
  imports: [
    CommonModule,
    InitialsPipe,
    RouterModule,
    ProfileBannerComponent,
    FcCardComponent,
    FcIconComponent,
  ],
  providers: [ProfileService],
  template: `
    <div class="client-dash">
      <header class="client-header">
        <a class="back-btn" [routerLink]="isCoach() ? '/coach/dashboard' : '/client/dashboard'" aria-label="Volver al inicio">
          <fc-icon name="arrow-left" [size]="20" aria-hidden="true"></fc-icon>
        </a>
        <h1 class="page-title">Perfil y ajustes</h1>
      </header>

      <div class="profile-scroll">
        <!-- Banner Reutilizado con hueco reservado anti-CLS -->
        <div class="banner-wrap">
          @if (profile(); as p) {
            <app-profile-banner
              [name]="p.full_name"
              [initials]="p.full_name | initials"
              [rankLevel]="rankSvc.fullRank()?.rank?.level ?? 0"
              [rankName]="rankSvc.fullRank()?.rank?.name ?? 'Recluta'"
              [rankEmoji]="rankSvc.fullRank()?.rank?.symbol ?? '★'"
              [divLabel]="rankSvc.fullRank()?.divLabel ?? ''"
              [xpTotal]="rankSvc.athleteRank()?.xpTotal ?? 0"
              [goal]="profileSvc.goalLabel(p.goal)"
              [goalEmoji]="profileSvc.goalEmoji(p.goal)"
              [bannerColor]="p.banner_color ?? 'c0'"
              [bannerPattern]="p.banner_pattern ?? 'p0'"
              [equippedFrame]="p.equipped_frame ?? null" />
          } @else {
            <div class="banner-skeleton" aria-hidden="true">
              <div class="banner-skeleton-avatar"></div>
              <div class="banner-skeleton-lines">
                <div class="banner-skeleton-title"></div>
                <div class="banner-skeleton-pill"></div>
              </div>
            </div>
          }
        </div>

        <!-- Card de Rango Detallada -->
        <fc-card class="profile-card">
          <div class="xp-container">
            <div class="xp-header tabular-nums">
              <span class="xp-level-lbl font-display">{{ rankSvc.formatRankLabel(rankSvc.fullRank()) }}</span>
              <span class="xp-total-lbl font-display">{{ (rankSvc.athleteRank()?.xpTotal ?? 0) | number }} XP</span>
            </div>
            <div class="xp-bar-bg" role="progressbar" aria-label="Progreso al siguiente rango"
                 aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="safePct(rankSvc.fullRank()?.pct)">
              <div class="xp-bar-fill" [style.width.%]="safePct(rankSvc.fullRank()?.pct)"></div>
            </div>
            <p class="xp-next tabular-nums">Faltan {{ (rankSvc.fullRank()?.xpToNext ?? 0) | number }} XP para el siguiente rango</p>
          </div>
        </fc-card>

        <fc-card title="Ajustes de App" class="profile-card">
          <div class="glass-setting-item">
            <div class="setting-text">
              <span class="setting-title" id="theme-label">Tema visual</span>
              <span class="setting-sub">
                @if(themeService.preference() === 'dark') { Modo oscuro }
                @else if(themeService.preference() === 'light') { Modo claro }
                @else { Según el sistema }
              </span>
            </div>

            <div class="theme-switcher" role="group" aria-labelledby="theme-label">
              <button type="button" class="ts-btn" [class.active]="themeService.preference() === 'light'"
                      [attr.aria-pressed]="themeService.preference() === 'light'" (click)="themeService.setPreference('light')">Claro</button>
              <button type="button" class="ts-btn" [class.active]="themeService.preference() === 'system'"
                      [attr.aria-pressed]="themeService.preference() === 'system'" (click)="themeService.setPreference('system')">Sistema</button>
              <button type="button" class="ts-btn" [class.active]="themeService.preference() === 'dark'"
                      [attr.aria-pressed]="themeService.preference() === 'dark'" (click)="themeService.setPreference('dark')">Oscuro</button>
            </div>
          </div>
        </fc-card>

        <!-- Opciones de Personalización -->
        <h2 class="section-lbl">Personalización</h2>

        <nav class="nav-cards" aria-label="Personalización">
          <a class="menu-item" routerLink="frames">
            <span class="menu-icon" aria-hidden="true"><fc-icon name="user" [size]="20"></fc-icon></span>
            <span class="menu-text">
              <span class="menu-title">Marcos de avatar</span>
              <span class="menu-sub">Cambia el estilo de tu foto</span>
            </span>
            <fc-icon name="chevron-right" [size]="18" class="menu-arrow" aria-hidden="true"></fc-icon>
          </a>

          <a class="menu-item" routerLink="banner">
            <span class="menu-icon" aria-hidden="true"><fc-icon name="palette" [size]="20"></fc-icon></span>
            <span class="menu-text">
              <span class="menu-title">Banner de perfil</span>
              <span class="menu-sub">Colores y patrones de fondo</span>
            </span>
            <fc-icon name="chevron-right" [size]="18" class="menu-arrow" aria-hidden="true"></fc-icon>
          </a>
        </nav>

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
  themeService = inject(ThemeService);
  profile = this.profileSvc.profile;
  isCoach = signal(false);

  async ngOnInit() {
    await this.rankSvc.load();
    await this.profileSvc.load();

    // Detectar si es coach para el botón de volver
    const role = (this.auth as any).userRole?.() ?? 'client';
    this.isCoach.set(role === 'coach');
  }

  safePct(val: number | null | undefined): number {
    return typeof val === 'number' && Number.isFinite(val) ? Math.round(Math.min(100, Math.max(0, val))) : 0;
  }

  onThemeChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    const pref = select.value as ThemePreference;
    this.themeService.setPreference(pref);
  }
}
