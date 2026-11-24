import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ChatWindowComponent } from '../../shared/chat/chat-window.component';
import { UnreadMessagesService } from '../../messages/unread-messages.service';
import { toObservable } from '@angular/core/rxjs-interop';

@Component({
  selector: 'fc-client-chat',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ChatWindowComponent],
  template: `
    <div class="chat-screen">
      <div class="chat-main">
        @if (coachId() && coachName()) {
          <fc-chat-window
            [partnerId]="coachId()!"
            [partnerName]="coachName()!"
            [headingLevel]="1"
          />
        } @else {
          <div class="loading-state" role="status" aria-live="polite">
            <div class="chat-skeleton-stack" aria-hidden="true">
              <div class="chat-skeleton-bubble"></div>
              <div class="chat-skeleton-bubble own"></div>
              <div class="chat-skeleton-bubble"></div>
            </div>
            <span>Cargando conversación...</span>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      height: 100%;
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
      margin-bottom: calc(-1 * var(--space-4));
    }

    @media (min-width: 768px) {
      :host {
        margin-bottom: 0;
        padding-left: 0 !important;
        padding-right: 0 !important;
      }
    }

    .chat-screen {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      height: 100%;
      width: 100%;
      background: var(--bg);
      overflow: hidden;
    }

    .chat-main {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      width: 100%;
    }

    .loading-state {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--space-4);
      padding: var(--space-6);
      color: var(--text-subtle);
      font-size: var(--font-size-sm);
    }

    .chat-skeleton-stack {
      width: 100%;
      max-width: 320px;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .chat-skeleton-bubble {
      height: 48px;
      width: 72%;
      border-radius: var(--radius-lg);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }

    .chat-skeleton-bubble.own {
      align-self: flex-end;
      width: 60%;
    }

    fc-chat-window {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      height: 100%;
      width: 100%;
    }
  `]
})
export class ClientChatComponent implements OnInit {
  auth = inject(AuthService);
  router = inject(Router);
  unreadSvc = inject(UnreadMessagesService);

  coachId   = signal<string | null>(null);
  coachName = signal<string>('Tu entrenador');

  async ngOnInit(): Promise<void> {
    const profile = this.auth.profile();
    if (profile?.coachId) {
      this.loadChat(profile);
    } else {
      const sub = toObservable(this.auth.profile).subscribe(p => {
        if (p?.coachId) {
          this.loadChat(p);
          sub.unsubscribe();
        }
      });
    }
  }

  private async loadChat(profile: any): Promise<void> {
    this.coachId.set(profile.coachId);
    // Marcar mensajes del coach como leídos
    await this.unreadSvc.markAsRead(profile.id, profile.coachId);
  }
}
