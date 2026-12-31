import { Component, inject, effect, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterModule } from '@angular/router';
import { UnreadMessagesService } from '../messages/unread-messages.service';
import { AuthService } from '../../core/auth/auth.service';
import { ProfileService } from './profile/profile.service';
import { NotificationService } from '../../core/services/notification.service';
import { NotificationToastComponent } from '../../core/components/notification-toast/notification-toast.component';
import { ToastContainerComponent } from '../../shared/components/toast-container/toast-container.component';
import { UnlockCelebrationComponent } from '../../shared/components/unlock-celebration/unlock-celebration.component';
import { UnlockCelebrationService } from '../../shared/services/unlock-celebration/unlock-celebration.service';
import { RankChangeDetectorService } from '../../core/services/rank-change-detector.service';
import { FcButtonDirective } from '../../shared/components/button/fc-button.directive';
import { FcIconComponent } from '../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-client-layout',
  standalone: true,
  imports: [
    CommonModule, 
    RouterOutlet, 
    RouterModule, 
    NotificationToastComponent,
    ToastContainerComponent,
    UnlockCelebrationComponent,
    FcButtonDirective,
    FcIconComponent
  ],
  template: `
    <a href="#main-content" class="skip-link" [inert]="!!unlockSvc.activeUnlock()" [attr.aria-hidden]="unlockSvc.activeUnlock() ? 'true' : null">Saltar al contenido principal</a>
    <div class="app-layout">
      <!-- Capas de feedback (Z-Index alto pero no bloqueantes) -->
      <app-notification-toast />
      <app-toast-container />
      <app-unlock-celebration />

      <!-- Sidebar (Desktop ≥768px) -->
      <aside class="sidebar glass-panel" [inert]="!!unlockSvc.activeUnlock()" [attr.aria-hidden]="unlockSvc.activeUnlock() ? 'true' : null">
        <div class="sidebar-header">
          <div class="sidebar-logo">Fit<span>Coach</span></div>
        </div>

        <nav class="sidebar-nav" aria-label="Navegación principal escritorio">
          <a routerLink="/client/dashboard" routerLinkActive="active" class="sidebar-link">
            <fc-icon name="home" [size]="20" aria-hidden="true"></fc-icon>
            <span>Inicio</span>
          </a>

          <a routerLink="/client/workout" routerLinkActive="active" class="sidebar-link">
            <fc-icon name="dumbbell" [size]="20" aria-hidden="true"></fc-icon>
            <span>Entreno</span>
          </a>

          <a routerLink="/client/progress" routerLinkActive="active" class="sidebar-link">
            <fc-icon name="trending-up" [size]="20" aria-hidden="true"></fc-icon>
            <span>Progreso</span>
          </a>

          <a routerLink="/client/rank" routerLinkActive="active" class="sidebar-link">
            <fc-icon name="trophy" [size]="20" aria-hidden="true"></fc-icon>
            <span>Carrera</span>
          </a>

          <a routerLink="/client/rewards" routerLinkActive="active" class="sidebar-link">
            <fc-icon name="award" [size]="20" aria-hidden="true"></fc-icon>
            <span>Recompensas</span>
          </a>

          <a routerLink="/client/chat" routerLinkActive="active" class="sidebar-link">
            <div class="icon-wrap">
              <fc-icon name="message-square" [size]="20" aria-hidden="true"></fc-icon>
              @if (unreadSvc.totalUnread() > 0) {
                <span class="unread-badge" [attr.aria-label]="unreadSvc.totalUnread() + ' mensajes no leídos'">{{ unreadSvc.totalUnread() }}</span>
              }
            </div>
            <span>Chat</span>
          </a>

          <a routerLink="/client/profile" routerLinkActive="active" class="sidebar-link">
            <div class="icon-wrap">
              <fc-icon name="user" [size]="20" aria-hidden="true"></fc-icon>
              @if (!profileSvc.profile()?.profile_completed) {
                <span class="nav-badge-dot" aria-label="Perfil incompleto"></span>
              }
            </div>
            <span>Perfil</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-user glass-card">
            <div class="sidebar-avatar">
              {{ (profileSvc.profile()?.full_name ?? 'A')[0].toUpperCase() }}
            </div>
            <div class="sidebar-user-info">
              <div class="sidebar-user-name">{{ profileSvc.profile()?.full_name ?? 'Atleta' }}</div>
              <div class="sidebar-user-role">Atleta</div>
            </div>
          </div>
        </div>
      </aside>

      <!-- Área central (Lienzo) -->
      <main class="content-area" id="main-content" [inert]="!!unlockSvc.activeUnlock()" [attr.aria-hidden]="unlockSvc.activeUnlock() ? 'true' : null">
        <router-outlet></router-outlet>
      </main>

      <!-- Bottom Nav (Móvil <768px) -->
      <nav class="bottom-nav" aria-label="Navegación móvil" [inert]="!!unlockSvc.activeUnlock()" [attr.aria-hidden]="unlockSvc.activeUnlock() ? 'true' : null">
        <a 
          fcButton variant="nav" 
          routerLink="/client/dashboard"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <fc-icon name="home" [size]="20" aria-hidden="true"></fc-icon>
          <span>Inicio</span>
        </a>

        <a 
          fcButton variant="nav" 
          routerLink="/client/workout"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <fc-icon name="dumbbell" [size]="20" aria-hidden="true"></fc-icon>
          <span>Entreno</span>
        </a>

        <a 
          fcButton variant="nav" 
          routerLink="/client/progress"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <fc-icon name="trending-up" [size]="20" aria-hidden="true"></fc-icon>
          <span>Progreso</span>
        </a>

        <a 
          fcButton variant="nav" 
          routerLink="/client/chat"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <div class="icon-wrap">
            <fc-icon name="message-square" [size]="20" aria-hidden="true"></fc-icon>
            @if (unreadSvc.totalUnread() > 0) {
              <span class="unread-badge" [attr.aria-label]="unreadSvc.totalUnread() + ' mensajes no leídos'">{{ unreadSvc.totalUnread() }}</span>
            }
          </div>
          <span>Chat</span>
        </a>

        <a 
          fcButton variant="nav" 
          routerLink="/client/profile"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <div class="icon-wrap">
            <fc-icon name="user" [size]="20" aria-hidden="true"></fc-icon>
            @if (!profileSvc.profile()?.profile_completed) {
              <span class="nav-badge-dot" aria-label="Perfil incompleto"></span>
            }
          </div>
          <span>Perfil</span>
        </a>
      </nav>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100vh;
      height: 100dvh;
      width: 100vw;
      background-color: var(--c-bg-base);
    }

    /* Contenedor principal de la app */
    .app-layout {
      display: flex;
      height: 100%;
      width: 100%;
      overflow: hidden;
      background-color: var(--c-bg-base);
      position: relative;
    }

    /* Sidebar (Desktop) */
    .sidebar {
      display: none;
      width: 240px;
      flex-shrink: 0;
      flex-direction: column;
      border-right: 1px solid var(--c-glass-border);
      background: var(--c-glass-surface);
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      z-index: 100;
      padding: 24px 16px 16px;
    }

    .sidebar-header {
      margin-bottom: 28px;
      padding: 0 8px;
    }

    .sidebar-logo {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--text);
    }
    .sidebar-logo span {
      color: var(--c-accent-emerald);
    }

    .sidebar-nav {
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
    }

    .sidebar-link {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      min-height: var(--touch-target-min, 44px);
      box-sizing: border-box;
      border-radius: 12px;
      color: var(--c-text-3);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      transition: transform 0.15s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .sidebar-link:hover {
      background: var(--c-glass-card-hover, rgba(255, 255, 255, 0.05));
      color: var(--text);
    }

    .sidebar-link:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: -2px;
    }

    .sidebar-link.active {
      background: var(--nav-active-bg, rgba(16, 185, 129, 0.14));
      color: var(--nav-active-text, #34D399);
      font-weight: 600;
    }

    .sidebar-link.active svg,
    .sidebar-link.active fc-icon {
      stroke: var(--nav-active-text, #34D399);
      color: var(--nav-active-text, #34D399);
    }

    .sidebar-footer {
      padding-top: 16px;
      border-top: 1px solid var(--c-glass-border);
    }

    .sidebar-user {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 12px;
    }

    .sidebar-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--accent);
      color: var(--accent-contrast, #ffffff);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 13px;
    }

    .sidebar-user-info {
      flex: 1;
      min-width: 0;
    }

    .sidebar-user-name {
      font-size: 13px;
      font-weight: 600;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sidebar-user-role {
      font-size: var(--font-size-xs, 0.75rem);
      color: var(--c-text-3);
    }

    /* Área central (Lienzo) */
    .content-area {
      flex: 1;
      overflow-y: auto;
      position: relative;
      padding-bottom: calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px) + var(--space-4, 16px)); 
      scroll-behavior: smooth;
      display: flex;
      flex-direction: column;
    }

    /* Bottom Nav (Móvil) */
    .bottom-nav {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      height: calc(var(--nav-height-mobile, 72px) + env(safe-area-inset-bottom, 0px));
      display: flex;
      justify-content: space-around;
      align-items: center;
      z-index: 50;
      border-top: 1px solid var(--c-glass-border);
      background: var(--c-glass-surface);
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      padding: 0 8px env(safe-area-inset-bottom, 0px);
      box-sizing: border-box;
    }

    .icon-wrap { position: relative; display: flex; align-items: center; justify-content: center; }
    
    .unread-badge {
      position: absolute;
      top: -6px; right: -8px;
      background: var(--danger);
      color: white;
      font-size: var(--font-size-xs, 0.75rem);
      font-weight: 600;
      min-width: 16px; height: 16px;
      border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 0 0 2px var(--c-bg-base);
      padding: 0 4px;
    }

    .nav-badge-dot {
      position: absolute;
      top: -2px; right: -2px;
      width: 8px; height: 8px;
      background: var(--c-accent-emerald);
      border-radius: 50%;
      box-shadow: 0 0 0 2px var(--c-bg-base);
    }

    /* Media Query: Desktop Breakpoint (≥768px) */
    @media (min-width: 768px) {
      .sidebar { 
        display: flex; 
      }
      .bottom-nav { 
        display: none !important; 
      }
      .content-area { 
        padding-bottom: 0; 
      }
      
      .content-area > * {
        max-width: 1040px;
        width: 100%;
        margin: 0 auto;
        padding-left: var(--space-4, 16px);
        padding-right: var(--space-4, 16px);
      }
    }
  `]
})
export class ClientLayoutComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private auth = inject(AuthService);
  unreadSvc = inject(UnreadMessagesService);
  profileSvc = inject(ProfileService);
  private notifSvc = inject(NotificationService);
  private rankDetector = inject(RankChangeDetectorService);
  unlockSvc = inject(UnlockCelebrationService);
  private initializedForUserId: string | null = null;

  constructor() {
    effect(() => {
      const userId = this.auth.profile()?.id ?? this.auth.user()?.id ?? null;
      if (!userId || userId === this.initializedForUserId) return;
      this.initializedForUserId = userId;
      void this.bootstrapSession(userId);
    });
  }

  ngOnInit(): void {
    this.unlockSvc.restorePending();
    const userId = this.auth.profile()?.id ?? this.auth.user()?.id ?? null;
    if (userId && userId !== this.initializedForUserId) {
      this.initializedForUserId = userId;
      void this.bootstrapSession(userId);
    }
  }

  private async bootstrapSession(userId: string): Promise<void> {
    this.unreadSvc.loadUnread(userId);
    this.unreadSvc.subscribeRealtime(userId);

    await this.notifSvc.load();
    this.notifSvc.subscribe();
    await this.rankDetector.initialize(userId);
  }

  triggerHapticFeedback() {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }
  }

  ngOnDestroy() {
    this.unreadSvc.unsubscribe();
    this.notifSvc.unsubscribe();
    this.rankDetector.reset();
    this.initializedForUserId = null;
  }
}
