import {
  Component, signal, inject,
  ChangeDetectionStrategy
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { FcButtonDirective } from '../../shared/components/button/fc-button.directive';
import { FcIconComponent } from '../../shared/components/icon/fc-icon.component';

type CodeStatus = 'idle' | 'checking' | 'valid' | 'invalid';

@Component({
  selector: 'fc-register-client',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, FcButtonDirective, FcIconComponent],
  template: `
    <main class="auth-screen">
      <div class="auth-card">

        <a routerLink="/auth/login" class="back-link">← Volver</a>
        <h1 class="auth-title">Unirme a mi entrenador</h1>
        <p class="auth-sub">Tu entrenador te habrá enviado un código de acceso.</p>

        @if (error()) {
          <div id="reg-client-error" class="auth-error" role="alert">{{ error() }}</div>
        }

        <!-- Código de invitación — lo primero, bloquea el resto -->
        <div class="field-group">
          <label class="field-label" for="reg-invite-code">Código de invitación</label>
          <div class="code-input-wrap">
            <input
              id="reg-invite-code"
              type="text"
              inputmode="text"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck="false"
              placeholder="CARLOS-A3F7"
              maxlength="12"
              style="text-transform: uppercase; letter-spacing: .1em; font-weight: 500"
              [ngModel]="inviteCode()"
              (ngModelChange)="onCodeChange($event)"
              [attr.aria-invalid]="codeStatus() === 'invalid'"
              [attr.aria-describedby]="codeStatus() === 'invalid' ? 'code-error' : null"
            />
            <div class="code-status" [class]="codeStatus()">
              @switch (codeStatus()) {
                @case ('checking') { <span class="spinner"></span> }
                @case ('valid')    { <span class="check-icon">✓</span> }
                @case ('invalid')  { <span class="x-icon">✗</span> }
              }
            </div>
          </div>
          @if (codeStatus() === 'valid') {
            <div class="coach-reveal">
              <div class="coach-reveal-av">
                {{ coachName().split(' ').map(p => p[0]).join('').slice(0,2).toUpperCase() }}
              </div>
              <div>
                <div class="coach-reveal-text">Tu entrenador es</div>
                <div class="coach-reveal-name">{{ coachName() }}</div>
              </div>
            </div>
          }
          @if (codeStatus() === 'invalid') {
            <p id="code-error" class="code-hint-err" role="alert">Código no válido o expirado</p>
          }
        </div>

        <!-- Resto del formulario, solo visible si el código es válido -->
        @if (codeStatus() === 'valid') {
          <div class="field-group">
            <label class="field-label" for="reg-client-name">Tu nombre</label>
            <input
              id="reg-client-name"
              type="text"
              inputmode="text"
              autocomplete="name"
              autocapitalize="words"
              placeholder="María López"
              [(ngModel)]="name"
              [attr.aria-invalid]="!!error()"
              [attr.aria-describedby]="error() ? 'reg-client-error' : null"
              required
            />
          </div>

          <div class="field-group">
            <label class="field-label" for="reg-client-email">Email</label>
            <input
              id="reg-client-email"
              type="email"
              inputmode="email"
              autocomplete="email"
              autocapitalize="none"
              spellcheck="false"
              placeholder="maria@email.com"
              [(ngModel)]="email"
              [attr.aria-invalid]="!!error()"
              [attr.aria-describedby]="error() ? 'reg-client-error' : null"
              required
            />
          </div>

          <div class="field-group">
            <label class="field-label" for="reg-client-pwd">Contraseña</label>
            <div class="password-input-wrap">
              <input
                id="reg-client-pwd"
                [type]="showPassword() ? 'text' : 'password'"
                autocomplete="new-password"
                placeholder="Mínimo 8 caracteres"
                [(ngModel)]="password"
                [attr.aria-invalid]="!!error()"
                [attr.aria-describedby]="error() ? 'reg-client-error' : null"
                required
              />
              <button
                type="button"
                class="password-toggle-btn"
                (click)="showPassword.set(!showPassword())"
                [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                [attr.aria-pressed]="showPassword()"
              >
                <fc-icon [name]="showPassword() ? 'eye-off' : 'eye'" [size]="20" aria-hidden="true"></fc-icon>
              </button>
            </div>
          </div>

          <button
            type="button"
            fcButton fullWidth
            [disabled]="loading() || !isValid()"
            (click)="onRegister()"
          >
            {{ loading() ? 'Creando cuenta...' : 'Crear cuenta y empezar' }}
          </button>
        }

      </div>
    </main>
  `,
  styleUrl: './auth.css'
})
export class RegisterClientComponent {
  private auth = inject(AuthService);

  inviteCode   = signal('');
  coachName    = signal('');
  codeStatus   = signal<CodeStatus>('idle');
  showPassword = signal(false);

  name     = '';
  email    = '';
  password = '';
  loading  = signal(false);
  error    = signal('');

  private debounceTimer: any;

  onCodeChange(value: string): void {
    const code = value.toUpperCase();
    this.inviteCode.set(code);
    this.coachName.set('');

    if (code.length < 6) {
      this.codeStatus.set('idle');
      return;
    }

    // Debounce 600ms para no disparar una query por cada tecla
    clearTimeout(this.debounceTimer);
    this.codeStatus.set('checking');
    this.debounceTimer = setTimeout(() => this.checkCode(code), 600);
  }

  private async checkCode(code: string): Promise<void> {
    try {
      const result = await this.auth.validateInviteCode(code);
      this.coachName.set(result.coachName);
      this.codeStatus.set('valid');
    } catch {
      this.codeStatus.set('invalid');
    }
  }

  isValid(): boolean {
    return this.codeStatus() === 'valid'
      && this.name.trim().length > 2
      && this.email.includes('@')
      && this.password.length >= 8;
  }

  async onRegister(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.registerClient(
        this.email, this.password,
        this.name, this.inviteCode()
      );
    } catch (e: any) {
      this.error.set(e.message);
      this.loading.set(false);
    }
  }
}
