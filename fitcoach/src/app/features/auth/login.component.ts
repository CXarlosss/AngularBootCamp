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
  selector: 'fc-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, FcButtonDirective, FcIconComponent],
  template: `
    <main class="auth-screen">
      <div class="auth-card">

        <div class="auth-logo">Fit<span>Coach</span></div>

        <h1 class="auth-title">Bienvenido de nuevo</h1>
        <p class="auth-sub">Entra a tu cuenta para continuar</p>

        @if (error()) {
          <div id="login-error" class="auth-error" role="alert">{{ error() }}</div>
        }

        <form (ngSubmit)="onLogin()" #loginForm="ngForm">
          <div class="field-group">
            <label class="field-label" for="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              name="email"
              inputmode="email"
              autocomplete="email"
              autocapitalize="none"
              spellcheck="false"
              placeholder="tu@email.com"
              [(ngModel)]="email"
              [attr.aria-invalid]="!!error()"
              [attr.aria-describedby]="error() ? 'login-error' : null"
              required
            />
          </div>

          <div class="field-group">
            <label class="field-label" for="login-password">Contraseña</label>
            <div class="password-input-wrap">
              <input
                id="login-password"
                [type]="showPassword() ? 'text' : 'password'"
                name="password"
                autocomplete="current-password"
                placeholder="••••••••"
                [(ngModel)]="password"
                [attr.aria-invalid]="!!error()"
                [attr.aria-describedby]="error() ? 'login-error' : null"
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
            type="submit"
            fcButton fullWidth
            [disabled]="loading() || !loginForm.form.valid"
          >
            {{ loading() ? 'Entrando...' : 'Entrar' }}
          </button>
        </form>

        <div class="auth-divider">¿Primera vez aquí?</div>

        <a routerLink="/auth/register-coach" fcButton variant="ghost" fullWidth>
          Soy entrenador — crear cuenta
        </a>
        <a routerLink="/auth/register-client" fcButton variant="ghost" fullWidth>
          Soy cliente — tengo un código
        </a>

      </div>
    </main>
  `,
  styleUrl: './auth.css'
})
export class LoginComponent {
  private auth = inject(AuthService);

  email        = '';
  password     = '';
  loading      = signal(false);
  error        = signal('');
  showPassword = signal(false);

  async onLogin(): Promise<void> {
    if (!this.email || !this.password) {
      this.error.set('Completa todos los campos');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.login(this.email, this.password);
    } catch (e: any) {
      this.error.set(e.message);
    } finally {
      this.loading.set(false);
    }
  }
}
