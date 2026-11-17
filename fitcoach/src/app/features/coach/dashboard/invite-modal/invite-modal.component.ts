import {
  Component, Output, EventEmitter, inject, signal, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InvitationService, Invitation } from '../../../invitations/invitation.service';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'app-invite-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, FcIconComponent],
  template: `
    <button type="button" class="backdrop" (click)="close.emit()" aria-label="Cerrar modal"></button>

    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="invite-modal-title">
      <div class="handle"></div>

      @if (!invitation()) {
        <!-- Formulario -->
        <h2 class="title" id="invite-modal-title">Invitar cliente</h2>
        <p class="subtitle">Genera un enlace único. El cliente lo abre, se registra y aparece en tu dashboard.</p>

        <label class="field-label" for="invite-client-email">Email del cliente (opcional)</label>
        <input
          id="invite-client-email"
          class="field-input"
          type="email"
          [(ngModel)]="email"
          placeholder="cliente@email.com"
          autocomplete="off" />

        <p class="field-hint">Si lo añades, el cliente verá su nombre pre-rellenado al registrarse.</p>

        <button type="button" class="btn-primary" [disabled]="loading()" (click)="generate()">
          {{ loading() ? 'Generando...' : 'Generar invitación' }}
        </button>

      } @else {
        <!-- Resultado -->
        <div class="success-icon">
          <fc-icon name="check" [size]="24" aria-hidden="true"></fc-icon>
        </div>
        <h2 class="title" id="invite-modal-title">Invitación lista</h2>
        <p class="subtitle">Caduca en 7 días. Comparte el enlace o el código.</p>

        <!-- Enlace -->
        <button type="button" class="copy-row" (click)="copy('url')" aria-label="Copiar enlace de registro">
          <div class="copy-content">
            <span class="copy-label">Enlace de registro</span>
            <span class="copy-value">{{ shortUrl() }}</span>
          </div>
          <span class="copy-btn">
            @if (copied() === 'url') {
              <fc-icon name="check" [size]="14" aria-hidden="true"></fc-icon>
            } @else {
              Copiar
            }
          </span>
        </button>

        <!-- Código -->
        <button type="button" class="copy-row" (click)="copy('code')" aria-label="Copiar código de registro">
          <div class="copy-content">
            <span class="copy-label">Código manual</span>
            <span class="copy-value code">{{ invitation()!.code }}</span>
          </div>
          <span class="copy-btn">
            @if (copied() === 'code') {
              <fc-icon name="check" [size]="14" aria-hidden="true"></fc-icon>
            } @else {
              Copiar
            }
          </span>
        </button>

        <!-- Share nativo -->
        @if (canShare()) {
          <button type="button" class="btn-share" (click)="share()">
            Compartir por WhatsApp / SMS
          </button>
        }

        <button type="button" class="btn-secondary" (click)="reset()">
          Generar otra invitación
        </button>
        <button type="button" class="btn-text" (click)="close.emit()">
          Cerrar
        </button>
      }
    </div>
  `,
  styleUrl: './invite-modal.component.scss',
})
export class InviteModalComponent {
  @Output() close = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscape() {
    this.close.emit();
  }

  private svc = inject(InvitationService);

  email      = '';
  loading    = signal(false);
  invitation = signal<Invitation | null>(null);
  copied     = signal<'url' | 'code' | null>(null);

  canShare = () => !!navigator.share;

  shortUrl(): string {
    const inv = this.invitation();
    if (!inv) return '';
    const url = this.svc.buildInviteUrl(inv.code);
    return url.replace('https://', '').replace('http://', '');
  }

  async generate() {
    this.loading.set(true);
    try {
      const inv = await this.svc.createInvitation(this.email || undefined);
      this.invitation.set(inv);
    } catch (e: any) {
      console.error('Error generando invitación:', e.message);
    } finally {
      this.loading.set(false);
    }
  }

  copy(type: 'url' | 'code') {
    const inv = this.invitation();
    if (!inv) return;

    const text = type === 'url'
      ? this.svc.buildInviteUrl(inv.code)
      : inv.code;

    navigator.clipboard.writeText(text);
    this.copied.set(type);
    setTimeout(() => this.copied.set(null), 2000);
  }

  async share() {
    const inv = this.invitation();
    if (!inv) return;
    await navigator.share({
      title: 'FitCoach — Tu acceso',
      text:  `Tu entrenador te ha invitado a FitCoach. Usa el código ${inv.code} o entra aquí:`,
      url:   this.svc.buildInviteUrl(inv.code),
    });
  }

  reset() {
    this.invitation.set(null);
    this.email = '';
  }
}
