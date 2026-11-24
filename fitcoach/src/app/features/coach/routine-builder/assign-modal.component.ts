import {
  Component, inject, signal, OnInit, AfterViewInit,
  ChangeDetectionStrategy, output, HostListener, ElementRef, ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CoachService } from '../../../core/services/coach.service';
import { Profile } from '../../../core/models/profile.model';
import { AuthService } from '../../../core/auth/auth.service';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-assign-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcIconComponent],
  template: `
    <div class="modal-backdrop">
      <button
        type="button"
        class="modal-backdrop-btn"
        (click)="cancelled.emit()"
        aria-label="Cerrar ventana de asignación"
      ></button>

      <div
        #dialogBox
        class="modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-modal-title"
        tabindex="-1"
      >
        <div class="modal-header">
          <div>
            <h2 class="modal-title" id="assign-modal-title">Asignar rutina a clientes</h2>
            <p class="modal-sub">Selecciona uno o varios atletas. La rutina empieza hoy.</p>
          </div>
          <button
            type="button"
            class="modal-close-btn"
            (click)="cancelled.emit()"
            aria-label="Cerrar"
          >
            <fc-icon name="x" [size]="18" aria-hidden="true"></fc-icon>
          </button>
        </div>

        <div class="client-list">
          @for (client of clients(); track client.id) {
            <label class="client-item" [class.selected]="selected().has(client.id)">
              <div class="client-av" aria-hidden="true">{{ initials(client.fullName) }}</div>
              <span class="client-name">{{ client.fullName }}</span>
              <input
                type="checkbox"
                class="client-checkbox"
                [checked]="selected().has(client.id)"
                (change)="toggle(client.id)"
              />
            </label>
          }
        </div>

        @if (clients().length === 0 && !loading()) {
          <p class="no-clients">Aún no tienes clientes vinculados.</p>
        }

        <div class="modal-actions">
          <button type="button" class="btn-secondary" (click)="cancelled.emit()">Cancelar</button>
          <button
            type="button"
            class="btn-primary"
            [disabled]="selected().size === 0"
            (click)="onConfirm()"
          >
            Asignar a {{ selected().size }}
            {{ selected().size === 1 ? 'cliente' : 'clientes' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop,
    .modal-backdrop * {
      box-sizing: border-box;
    }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(8, 10, 15, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      z-index: 200;
      padding: 0;
    }

    .modal-backdrop-btn {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: none;
      background: transparent;
      cursor: default;
      padding: 0;
      margin: 0;
    }

    .modal-box {
      position: relative;
      z-index: 1;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg) var(--radius-lg) 0 0;
      padding: var(--space-5) var(--space-5) max(var(--space-5), env(safe-area-inset-bottom, 0px));
      width: 100%;
      max-height: 85dvh;
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      box-shadow: var(--shadow-lg);
      color: var(--text);
    }

    .modal-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .modal-title {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-extrabold);
      color: var(--text);
      margin: 0 0 var(--space-1);
    }

    .modal-sub {
      font-size: var(--font-size-sm);
      color: var(--text-subtle);
      margin: 0;
    }

    .modal-close-btn {
      min-width: var(--touch-target-min);
      min-height: var(--touch-target-min);
      width: var(--touch-target-min);
      height: var(--touch-target-min);
      border-radius: var(--radius-md);
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
    }

    .client-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      overflow-y: auto;
      min-height: 0;
      flex: 1;
    }

    .client-item {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      min-height: var(--input-min-height);
      padding: var(--space-2-5) var(--space-3);
      border-radius: var(--radius-md);
      background: var(--surface-2);
      border: 1px solid var(--border);
      cursor: pointer;
    }

    .client-item.selected {
      border-color: var(--accent-text);
      background: var(--badge-accent-bg);
    }

    .client-av {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-full);
      background: var(--accent);
      color: var(--accent-contrast);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-extrabold);
      flex-shrink: 0;
    }

    .client-name {
      flex: 1;
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--text);
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .client-checkbox {
      width: 22px;
      height: 22px;
      accent-color: var(--accent);
      flex-shrink: 0;
    }

    .no-clients {
      text-align: center;
      color: var(--text-subtle);
      font-size: var(--font-size-sm);
      padding: var(--space-6);
      margin: 0;
    }

    .modal-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--touch-target-gap);
      justify-content: flex-end;
    }

    .btn-secondary,
    .btn-primary {
      flex: 1 1 130px;
      min-height: var(--input-min-height);
      padding: var(--space-2-5) var(--space-4);
      border-radius: var(--radius-md);
      font-family: inherit;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      cursor: pointer;
    }

    .btn-secondary {
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
    }

    .btn-primary {
      background: var(--accent);
      color: var(--accent-contrast);
      border: none;
    }

    .btn-primary:disabled {
      background: var(--surface-2);
      color: var(--text-subtle);
      border: 1px solid var(--border);
      cursor: not-allowed;
    }

    .modal-close-btn:focus-visible,
    .btn-secondary:focus-visible,
    .btn-primary:focus-visible,
    .client-checkbox:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    @media (min-width: 640px) {
      .modal-backdrop {
        align-items: center;
        padding: var(--space-5);
      }
      .modal-box {
        width: 440px;
        max-width: 100%;
        border-radius: var(--radius-lg);
        padding: var(--space-6);
      }
      .btn-secondary,
      .btn-primary {
        flex: 0 1 auto;
      }
    }
  `]
})
export class AssignModalComponent implements OnInit, AfterViewInit {
  private coachSvc = inject(CoachService);
  private auth     = inject(AuthService);

  @ViewChild('dialogBox') dialogBox?: ElementRef<HTMLElement>;

  confirmed = output<string[]>();
  cancelled = output<void>();

  clients  = signal<Profile[]>([]);
  selected = signal<Set<string>>(new Set());
  loading  = signal(true);

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.cancelled.emit();
      return;
    }
    if (event.key === 'Tab' && this.dialogBox) {
      const focusables = this.dialogBox.nativeElement.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  ngAfterViewInit(): void {
    this.dialogBox?.nativeElement.focus();
  }

  async ngOnInit(): Promise<void> {
    const coachId = this.auth.profile()!.id;
    const clients = await this.coachSvc.getClients(coachId);
    this.clients.set(clients);
    this.loading.set(false);
  }

  toggle(clientId: string): void {
    this.selected.update(s => {
      const next = new Set(s);
      next.has(clientId) ? next.delete(clientId) : next.add(clientId);
      return next;
    });
  }

  onConfirm(): void {
    this.confirmed.emit([...this.selected()]);
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase();
  }
}
