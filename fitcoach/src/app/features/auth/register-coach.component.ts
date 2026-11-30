import {
  Component, signal, inject,
  ChangeDetectionStrategy
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { FcButtonDirective } from '../../shared/components/button/fc-button.directive';
import { FcIconComponent } from '../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-register-coach',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, FcButtonDirective, FcIconComponent],
  template: `
    <main class="auth-screen">
      <div class="auth-card">

        <a routerLink="/auth/login" class="back-link">← Volver</a>
        <h1 class="auth-title">Crear cuenta de entrenador</h1>
        <p class="auth-sub">
          Recibirás un código único para invitar a tus clientes.
        </p>

        @if (error()) {
          <div id="reg-coach-error" class="auth-error" role="alert">{{ error() }}</div>
        }

        <div class="field-group">
          <label class="field-label" for="reg-coach-name">Tu nombre completo</label>
          <input
            id="reg-coach-name"
            type="text"
            inputmode="text"
            autocomplete="name"
            autocapitalize="words"
            placeholder="Carlos García"
            [(ngModel)]="name"
            [attr.aria-invalid]="!!error()"
            [attr.aria-describedby]="error() ? 'reg-coach-error' : null"
            required
          />
        </div>

        <div class="field-group">
          <label class="field-label" for="reg-coach-email">Email profesional</label>
          <input
            id="reg-coach-email"
            type="email"
            inputmode="email"
            autocomplete="email"
            autocapitalize="none"
            spellcheck="false"
            placeholder="carlos@tugimnasio.com"
            [(ngModel)]="email"
            [attr.aria-invalid]="!!error()"
            [attr.aria-describedby]="error() ? 'reg-coach-error' : null"
            required
          />
        </div>

        <div class="field-group">
          <label class="field-label" for="reg-coach-pwd">Contraseña</label>
          <div class="password-input-wrap">
            <input
              id="reg-coach-pwd"
              [type]="showPassword() ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="Mínimo 8 caracteres"
              [(ngModel)]="password"
              [attr.aria-invalid]="!!error()"
              [attr.aria-describedby]="error() ? 'reg-coach-error' : null"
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
          {{ loading() ? 'Creando cuenta...' : 'Crear cuenta y obtener código' }}
        </button>

      </div>
    </main>
  `,
  styleUrl: './auth.css'
})
export class RegisterCoachComponent {
  private auth = inject(AuthService);

  name         = '';
  email        = '';
  password     = '';
  loading      = signal(false);
  error        = signal('');
  showPassword = signal(false);

  isValid(): boolean {
    return this.name.trim().length > 2
      && this.email.includes('@')
      && this.password.length >= 8;
  }

  async onRegister(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.registerCoach(this.email, this.password, this.name);
    } catch (e: any) {
      this.error.set(e.message);
    } finally {
      this.loading.set(false);
    }
  }
}
