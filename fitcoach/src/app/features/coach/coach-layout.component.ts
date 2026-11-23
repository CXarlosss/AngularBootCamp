import {
  Component, inject, ChangeDetectionStrategy, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ChatStore } from '../../state/chat.store';
import { UnreadMessagesService } from '../messages/unread-messages.service';
import { NotificationService } from '../../core/services/notification.service';
import { NotificationToastComponent } from '../../core/components/notification-toast/notification-toast.component';
import { NotificationBellComponent } from '../../core/components/notification-bell/notification-bell.component';
import { FcIconComponent } from '../../shared/components/icon/fc-icon.component';
import { FcButtonDirective } from '../../shared/components/button/fc-button.directive';

@Component({
  selector: 'fc-coach-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, 
    RouterModule, 
    NotificationToastComponent, 
    NotificationBellComponent, 
    FcIconComponent,
    FcButtonDirective
  ],
  template: `
    <a href="#coach-main-content" class="skip-link">Saltar al contenido principal</a>
    <app-notification-toast />
    <div class="dash-layout">
      <!-- ── Mobile Top Header (<768px) ── -->
      <header class="coach-mobile-header" aria-label="Cabecera del entrenador móvil">
        <div class="coach-mobile-logo">Fit<span>Coach</span></div>
        <div class="coach-mobile-actions">
          <app-notification-bell />
        </div>
      </header>

      <!-- ── Desktop Sidebar (≥768px) ── -->
      <nav class="sidebar" aria-label="Navegación del entrenador escritorio">
        <div class="sidebar-logo">Fit<span>Coach</span></div>
        
        <!-- Campana de notificaciones en sidebar para coach -->
        <div class="sidebar-bell-wrap">
          <app-notification-bell />
        </div>

        <div class="nav-section">
          <a class="nav-item" 
            routerLink="/coach/dashboard"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: false }">
            <fc-icon name="layout-dashboard" [size]="20" aria-hidden="true"></fc-icon>
            <span>Dashboard</span>
          </a>
          <a class="nav-item" 
            routerLink="/coach/clients"
            routerLinkActive="active">
            <fc-icon name="users" [size]="20" aria-hidden="true"></fc-icon>
            <span>Clientes</span>
          </a>
          <a class="nav-item" 
            routerLink="/coach/routine-builder"
            routerLinkActive="active">
            <fc-icon name="clipboard-list" [size]="20" aria-hidden="true"></fc-icon>
            <span>Rutinas</span>
          </a>
          <a class="nav-item" 
            routerLink="/coach/inbox"
            routerLinkActive="active">
            <fc-icon name="message-square" [size]="20" aria-hidden="true"></fc-icon>
            <span>Mensajes</span>
            @if (unreadSvc.totalUnread() > 0) {
              <span class="nav-badge" [attr.aria-label]="unreadSvc.totalUnread() + ' mensajes no leídos'">{{ unreadSvc.totalUnread() }}</span>
            }
          </a>
        </div>

        <div class="sidebar-bottom">
          <div class="sidebar-profile">
            <div class="sidebar-av">{{ initials(profile()?.fullName ?? 'CC') }}</div>
            <div>
              <div class="sidebar-name">{{ profile()?.fullName }}</div>
              <div class="sidebar-role">Entrenador</div>
            </div>
          </div>
        </div>
      </nav>

      <!-- ── Main content ── -->
      <main class="dash-main" id="coach-main-content">
        <router-outlet />
      </main>

      <!-- ── Bottom Nav (Móvil <768px) ── -->
      <nav class="coach-bottom-nav" aria-label="Navegación del entrenador móvil">
        <a 
          fcButton variant="nav" 
          routerLink="/coach/dashboard"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: false }"
          (click)="triggerHapticFeedback()"
        >
          <fc-icon name="layout-dashboard" [size]="20" aria-hidden="true"></fc-icon>
          <span>Dashboard</span>
        </a>

        <a 
          fcButton variant="nav" 
          routerLink="/coach/clients"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <fc-icon name="users" [size]="20" aria-hidden="true"></fc-icon>
          <span>Clientes</span>
        </a>

        <a 
          fcButton variant="nav" 
          routerLink="/coach/routine-builder"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <fc-icon name="clipboard-list" [size]="20" aria-hidden="true"></fc-icon>
          <span>Rutinas</span>
        </a>

        <a 
          fcButton variant="nav" 
          routerLink="/coach/inbox"
          routerLinkActive="active"
          (click)="triggerHapticFeedback()"
        >
          <div class="icon-wrap">
            <fc-icon name="message-square" [size]="20" aria-hidden="true"></fc-icon>
            @if (unreadSvc.totalUnread() > 0) {
              <span class="unread-badge" [attr.aria-label]="unreadSvc.totalUnread() + ' mensajes no leídos'">{{ unreadSvc.totalUnread() }}</span>
            }
          </div>
          <span>Mensajes</span>
        </a>
      </nav>
    </div>
  `,
  styleUrl: './dashboard/coach-dashboard.component.css'
})
export class CoachLayoutComponent implements OnInit {
  auth   = inject(AuthService);
  store  = inject(ChatStore);
  unreadSvc = inject(UnreadMessagesService);
  router = inject(Router);
  private notifSvc = inject(NotificationService);

  profile = this.auth.profile;

  async ngOnInit(): Promise<void> {
    const id = this.profile()?.id;
    if (id) {
      await this.store.loadConversations(id);
      
      // Notificaciones
      await this.notifSvc.load();
      this.notifSvc.subscribe();
    }
  }

  ngOnDestroy() {
    this.notifSvc.unsubscribe();
  }

  isActive(path: string): boolean {
    return this.router.url.startsWith(path);
  }

  goTo(path: string): void {
    this.router.navigate([path]);
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase();
  }

  triggerHapticFeedback(): void {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }
  }
}
