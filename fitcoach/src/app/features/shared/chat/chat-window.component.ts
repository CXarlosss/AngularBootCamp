import {
  Component, inject, ViewChild,
  ElementRef, AfterViewChecked,
  ChangeDetectionStrategy, OnInit, OnDestroy, input, output, effect
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatStore, ChatMessage } from '../../../state/chat.store';
import { AuthService } from '../../../core/auth/auth.service';
import { FcButtonDirective } from '../../../shared/components/button/fc-button.directive';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';
import { TypingService } from '../../../core/services/typing.service';

@Component({
  selector: 'fc-chat-window',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, DatePipe, FcButtonDirective, FcIconComponent],
  providers: [TypingService],
  template: `
    <div class="chat-window">

      <!-- ── Header ── -->
      <header class="chat-header">
        @if (showBackButton()) {
          <button
            type="button"
            class="chat-back-btn"
            aria-label="Volver a conversaciones"
            (click)="backClick.emit()"
          >
            <fc-icon name="arrow-left" [size]="20" aria-hidden="true"></fc-icon>
          </button>
        }

        <div class="chat-av" aria-hidden="true">{{ initials(partnerName()) }}</div>
        <div class="chat-header-info">
          @if (headingLevel() === 1) {
            <h1 class="chat-partner-name">{{ partnerName() }}</h1>
          } @else {
            <h2 class="chat-partner-name">{{ partnerName() }}</h2>
          }
          <span class="chat-status">
            @if (typing.partnerTyping()) {
              <span class="typing-status-pill">Escribiendo...</span>
            } @else {
              En línea
            }
          </span>
        </div>
      </header>

      <!-- ── Mensajes ── -->
      <div
        class="messages-area"
        #scrollArea
        tabindex="0"
        role="log"
        aria-live="polite"
        aria-label="Historial de mensajes"
      >

        @if (store.loadingHistory()) {
          <div class="loading-msgs" aria-busy="true" aria-label="Cargando mensajes">
            <div class="skeleton-msg"></div>
            <div class="skeleton-msg own"></div>
            <div class="skeleton-msg"></div>
          </div>
        }

        @for (msg of store.activeMessages(); track msg.id; let i = $index) {
          @if (shouldShowDateSeparator(i, store.activeMessages())) {
            <div class="date-separator" role="separator">
              <span>{{ formatDayLabel(msg.createdAt) }}</span>
            </div>
          }

          @switch (msg.type) {

            @case ('text') {
              <div class="bubble-wrap" [class.own]="msg.isOwn">
                <div class="bubble" [class.own]="msg.isOwn">
                  <p class="bubble-text">{{ msg.content }}</p>
                  <div class="bubble-meta">
                    <span class="bubble-time tabular-nums">
                      {{ msg.createdAt | date:'HH:mm' }}
                    </span>
                    @if (msg.isOwn) {
                      <span
                        class="read-ticks"
                        [class.read]="msg.status === 'read'"
                        [attr.aria-label]="msg.status === 'read' ? 'Leído' : 'Enviado'"
                      >
                        ✓✓
                      </span>
                    }
                  </div>
                </div>
              </div>
            }

            @case ('system') {
              <div class="system-msg">
                <span>{{ msg.content }}</span>
              </div>
            }

            @case ('routine_card') {
              <div class="bubble-wrap" [class.own]="msg.isOwn">
                <div class="routine-card-msg">
                  <div class="rc-icon" aria-hidden="true">
                    <fc-icon name="clipboard-list" [size]="20"></fc-icon>
                  </div>
                  <div class="rc-body">
                    <p class="rc-title">Rutina asignada</p>
                    <p class="rc-name">{{ msg.metadata?.['routineName'] }}</p>
                  </div>
                  <button
                    type="button"
                    class="rc-btn"
                    (click)="openRoutine(msg.metadata?.['routineId'])"
                  >
                    Ver
                  </button>
                </div>
              </div>
            }

            @case ('photo') {
              <div class="bubble-wrap" [class.own]="msg.isOwn">
                <div class="photo-msg">
                  <img
                    [src]="msg.metadata?.['photoUrl']"
                    alt="Foto de progreso"
                    loading="lazy"
                    class="photo-preview"
                  />
                  <p class="photo-caption">{{ msg.content }}</p>
                </div>
              </div>
            }
          }
        }

        @if (!store.loadingHistory() && store.activeMessages().length === 0) {
          <div class="empty-thread">
            <p class="empty-thread-title">Aún no hay mensajes</p>
            <p class="empty-thread-sub">Escribe el primer mensaje para iniciar la conversación con {{ partnerName() }}.</p>
          </div>
        }

        <!-- ── Indicador de escritura animado ── -->
        @if (typing.partnerTyping()) {
          <div class="typing-indicator-wrap" role="status" aria-live="polite">
            <div class="typing-bubble" aria-hidden="true">
              <span class="typing-dot"></span>
              <span class="typing-dot"></span>
              <span class="typing-dot"></span>
            </div>
            <span class="typing-label">{{ partnerName() }} está escribiendo...</span>
          </div>
        }

        <div #bottomAnchor></div>
      </div>

      <!-- ── Compositor de mensaje ── -->
      <div class="chat-input-area">
        <input
          #msgInput
          type="text"
          class="chat-input"
          placeholder="Escribe un mensaje..."
          aria-label="Escribe un mensaje"
          autocomplete="off"
          enterkeyhint="send"
          [(ngModel)]="draft"
          (input)="typing.notifyTyping()"
          (focus)="scrollToBottom()"
          (keydown.enter)="send()"
          [disabled]="store.sending()"
          maxlength="1000"
        />
        <button
          type="button"
          fcButton variant="primary" size="icon" elevated
          class="chat-send-btn"
          aria-label="Enviar mensaje"
          [disabled]="!draft.trim() || store.sending()"
          (click)="send()"
          (pointerdown)="$event.preventDefault()"
        >
          <fc-icon name="send" [size]="18" aria-hidden="true"></fc-icon>
        </button>
      </div>

    </div>
  `,
  styleUrl: './chat.css'
})
export class ChatWindowComponent implements OnInit, AfterViewChecked, OnDestroy {
  store  = inject(ChatStore);
  auth   = inject(AuthService);
  typing = inject(TypingService);

  partnerId      = input.required<string>();
  partnerName    = input.required<string>();
  showBackButton = input<boolean>(false);
  headingLevel   = input<1 | 2>(1);
  backClick      = output<void>();

  draft = '';
  private shouldScroll = false;
  private readonly handleViewportResize = () => {
    this.scrollToBottom();
  };

  @ViewChild('bottomAnchor') bottomAnchor!: ElementRef;
  @ViewChild('msgInput')     msgInput!: ElementRef<HTMLInputElement>;

  constructor() {
    // Unirse al canal privado de typing cuando cambie la conversación
    effect(() => {
      const pid = this.partnerId();
      const me  = this.auth.profile()?.id;
      if (pid && me) {
        void this.typing.join(me, pid);
      }
    });

    // Desactivar el indicador en cuanto llegue un nuevo mensaje del interlocutor
    effect(() => {
      const msgs = this.store.activeMessages();
      if (msgs.length > 0) {
        const last = msgs[msgs.length - 1];
        if (!last.isOwn) {
          this.typing.clearPartner();
        }
      }
    });
  }

  async ngOnInit(): Promise<void> {
    if (typeof window !== 'undefined' && window.visualViewport) {
      window.visualViewport.addEventListener('resize', this.handleViewportResize);
    }
    await this.store.openConversation(this.partnerId());
    this.shouldScroll = true;
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined' && window.visualViewport) {
      window.visualViewport.removeEventListener('resize', this.handleViewportResize);
    }
    this.store.closeConversation();
    void this.typing.leave();
  }

  scrollToBottom(): void {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    this.bottomAnchor?.nativeElement.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth'
    });
  }

  async send(): Promise<void> {
    if (!this.draft.trim()) return;
    const text  = this.draft;
    this.draft  = '';
    this.shouldScroll = true;
    await this.store.sendText(text);
    this.msgInput?.nativeElement.focus();
  }

  openRoutine(routineId: string): void {
    // Navegar a la vista de la rutina
    console.log('open routine', routineId);
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase();
  }

  shouldShowDateSeparator(index: number, messages: ChatMessage[]): boolean {
    if (index === 0) return true;
    const prev = messages[index - 1]?.createdAt;
    const curr = messages[index]?.createdAt;
    if (!prev || !curr) return false;
    return prev.toDateString() !== curr.toDateString();
  }

  formatDayLabel(date: Date): string {
    if (!date) return '';
    const today = new Date();
    if (date.toDateString() === today.toDateString()) return 'Hoy';
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return 'Ayer';
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }
}
