import {
  Component,
  inject,
  signal,
  ChangeDetectionStrategy,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ChatStore, Conversation } from '../../../state/chat.store';
import { AuthService } from '../../../core/auth/auth.service';
import { UnreadMessagesService } from '../../../features/messages/unread-messages.service';
import { ChatWindowComponent } from '../../shared/chat/chat-window.component';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-coach-inbox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, ChatWindowComponent, FcIconComponent],
  template: `
    <div class="inbox-layout" [class.has-selection]="!!selected()">
      <!-- ── Lista de conversaciones ── -->
      <aside class="conv-list" aria-label="Conversaciones con clientes">
        <div class="conv-list-header">
          <h1 class="inbox-title">Mensajes</h1>
          @if (store.unreadTotal() > 0) {
            <span
              class="inbox-unread-badge tabular-nums"
              [attr.aria-label]="store.unreadTotal() + ' mensajes sin leer'"
            >
              {{ store.unreadTotal() }}
            </span>
          }
        </div>

        @if (store.conversations().length > 0) {
          <ul class="conv-items">
            @for (conv of store.conversations(); track conv.partnerId) {
              <li class="conv-item-row">
                <button
                  type="button"
                  class="conv-item"
                  [class.active]="selected()?.partnerId === conv.partnerId"
                  [attr.aria-current]="selected()?.partnerId === conv.partnerId ? 'true' : null"
                  (click)="select(conv)"
                >
                  <div class="conv-av" aria-hidden="true">{{ initials(conv.partnerName) }}</div>
                  <div class="conv-info">
                    <div class="conv-top">
                      <span class="conv-name">{{ conv.partnerName }}</span>
                      <span class="conv-time tabular-nums">
                        {{ formatTime(conv.lastTime) }}
                      </span>
                    </div>
                    <div class="conv-bottom">
                      <span class="conv-last">{{ conv.lastMessage }}</span>
                      @if (conv.unread > 0) {
                        <span
                          class="conv-unread tabular-nums"
                          [attr.aria-label]="conv.unread + ' sin leer'"
                        >
                          {{ conv.unread }}
                        </span>
                      }
                    </div>
                  </div>
                </button>
              </li>
            }
          </ul>
        } @else {
          <div class="no-convs">
            <div class="no-convs-icon" aria-hidden="true">
              <fc-icon name="message-square" [size]="28"></fc-icon>
            </div>
            <p class="no-convs-title">Sin conversaciones aún</p>
            <p class="no-convs-sub">Vincula un atleta con un código de invitación para empezar a chatear.</p>
            <a class="no-convs-cta" routerLink="/coach/invite-codes">Invitar atleta</a>
          </div>
        }
      </aside>

      <!-- ── Ventana de chat activa ── -->
      <section class="chat-main" aria-label="Conversación activa">
        @if (selected(); as active) {
          @for (conv of [active]; track conv.partnerId) {
            <fc-chat-window
              [partnerId]="conv.partnerId"
              [partnerName]="conv.partnerName"
              [showBackButton]="true"
              [headingLevel]="2"
              (backClick)="clearSelection()"
            />
          }
        } @else {
          <div class="no-chat-selected">
            <div class="no-chat-icon" aria-hidden="true">
              <fc-icon name="message-square" [size]="32"></fc-icon>
            </div>
            <h2 class="no-chat-title">Selecciona una conversación</h2>
            <p class="no-chat-sub">Elige un atleta de la bandeja para ver su historial de mensajes y responder en tiempo real.</p>
          </div>
        }
      </section>
    </div>
  `,
  styleUrl: '../../shared/chat/chat.css',
})
export class CoachInboxComponent implements OnInit {
  store = inject(ChatStore);
  auth = inject(AuthService);
  unreadSvc = inject(UnreadMessagesService);
  selected = signal<Conversation | null>(null);

  async ngOnInit(): Promise<void> {
    await this.store.loadConversations(this.auth.profile()!.id);
  }

  select(conv: Conversation): void {
    this.selected.set(conv);
    const coachId = this.auth.profile()?.id;
    if (coachId) {
      this.unreadSvc.markAsRead(coachId, conv.partnerId);
    }
  }

  clearSelection(): void {
    this.selected.set(null);
  }

  initials(name: string): string {
    return name
      .split(' ')
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase();
  }

  formatTime(date: Date): string {
    if (!date || date.getTime() === 0) return '';
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    if (diff < 86400000)
      return date.toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      });
    if (diff < 604800000)
      return date.toLocaleDateString('es-ES', { weekday: 'short' });
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
  }
}
