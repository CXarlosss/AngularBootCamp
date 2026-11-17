import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterModule } from '@angular/router';
import { UnreadMessagesService } from '../messages/unread-messages.service';
import { AuthService } from '../../core/auth/auth.service';
import { ProfileService } from './profile/profile.service';
import { NotificationService } from '../../core/services/notification.service';
import { NotificationToastComponent } from '../../core/components/notification-toast/notification-toast.component';
import { ToastContainerComponent } from '../../shared/components/toast-container/toast-container.component';
import { UnlockCelebrationComponent } from '../../shared/components/unlock-celebration/unlock-celebration.component';
import { RankChangeDetectorService } from '../../core/services/rank-change-detector.service';
import { FcButtonDirective } from '../../shared/components/button/fc-button.directive';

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
    FcButtonDirective
  ],
  template: `
    <div class="app-layout">
      <!-- Capas de feedback (Z-Index alto pero no bloqueantes) -->
      <app-notification-toast />
      <app-toast-container />
      <app-unlock-celebration />

      <!-- Sidebar (Desktop ≥768px) -->
      <aside class="sidebar glass-panel">
        <div class="sidebar-header">
          <div class="sidebar-logo">Fit<span>Coach</span></div>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/client/dashboard" routerLinkActive="active" class="sidebar-link">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
            <span>Inicio</span>
          </a>

          <a routerLink="/client/workout" routerLinkActive="active" class="sidebar-link">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 5v14M18 5v14M2 9h4M18 9h4M2 15h4M18 15h4"/></svg>
            <span>Entreno</span>
          </a>

          <a routerLink="/client/progress" routerLinkActive="active" class="sidebar-link">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>
            <span>Progreso</span>
          </a>

          <a routerLink="/client/chat" routerLinkActive="active" class="sidebar-link">
            <div class="icon-wrap">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              @if (unreadSvc.totalUnread() > 0) {
                <span class="unread-badge">{{ unreadSvc.totalUnread() }}</span>
              }
            </div>
            <span>Chat</span>
          </a>

          <a routerLink="/client/profile" routerLinkActive="active" class="sidebar-link">
            <div class="icon-wrap">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              @if (!profileSvc.profile()?.profile_completed) {
                <span class="nav-badge-dot"></span>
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
      <main class="content-area">
        <router-outlet></router-outlet>
      </main>

      <!-- Bottom Nav (Móvil <768px) -->
      <nav class="bottom-nav">
        <a 
          fcButton variant="nav" 
          routerLink="/client/dashboard"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
          <span>Inicio</span>
        </a>

        <a 
          fcButton variant="nav" 
          routerLink="/client/workout"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 5v14M18 5v14M2 9h4M18 9h4M2 15h4M18 15h4"/></svg>
          <span>Entreno</span>
        </a>

        <a 
          fcButton variant="nav" 
          routerLink="/client/progress"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>
          <span>Progreso</span>
        </a>

        <a 
          fcButton variant="nav" 
          routerLink="/client/chat"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <div class="icon-wrap">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            @if (unreadSvc.totalUnread() > 0) {
              <span class="unread-badge">{{ unreadSvc.totalUnread() }}</span>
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
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            @if (!profileSvc.profile()?.profile_completed) {
              <span class="nav-badge-dot"></span>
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
      color: #ffffff;
    }
    .sidebar-logo span {
      color: var(--c-accent-emerald, #10B981);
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
      border-radius: 12px;
      color: var(--c-text-3, #94a3b8);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      transition: all 0.15s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .sidebar-link:hover {
      background: var(--c-glass-card-hover, rgba(255, 255, 255, 0.05));
      color: #ffffff;
    }

    .sidebar-link.active {
      background: rgba(16, 185, 129, 0.12);
      color: var(--c-accent-emerald, #10B981);
      font-weight: 600;
    }

    .sidebar-link.active svg {
      stroke: var(--c-accent-emerald, #10B981);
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
      background: var(--c-accent-emerald, #10B981);
      color: var(--bg);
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
      color: #ffffff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sidebar-user-role {
      font-size: var(--font-size-xs, 0.75rem);
      color: var(--c-text-3, #94a3b8);
    }

    /* Área central (Lienzo) */
    .content-area {
      flex: 1;
      overflow-y: auto;
      position: relative;
      padding-bottom: 80px; 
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
      height: 72px;
      display: flex;
      justify-content: space-around;
      align-items: center;
      z-index: 50;
      border-top: 1px solid var(--c-glass-border);
      background: var(--c-glass-surface);
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      padding: 0 8px env(safe-area-inset-bottom, 0);
    }

    .icon-wrap { position: relative; display: flex; align-items: center; justify-content: center; }
    
    .unread-badge {
      position: absolute;
      top: -6px; right: -8px;
      background: var(--danger, #B91C1C);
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
      background: var(--c-accent-emerald, #10B981);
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
        max-width: 860px;
        width: 100%;
        margin: 0 auto;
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

  async ngOnInit() {
    const userId = this.auth.profile()?.id;
    if (userId) {
      this.unreadSvc.loadUnread(userId);
      this.unreadSvc.subscribeRealtime(userId);
      
      await this.notifSvc.load();
      this.notifSvc.subscribe();
      this.rankDetector.initialize();
    }
  }

  triggerHapticFeedback() {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }
  }

  ngOnDestroy() {
    this.unreadSvc.unsubscribe();
    this.notifSvc.unsubscribe();
  }
}
