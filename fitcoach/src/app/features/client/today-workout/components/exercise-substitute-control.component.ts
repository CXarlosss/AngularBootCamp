import {
  Component,
  ChangeDetectionStrategy,
  HostListener,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogExercise } from '../../../../core/models/exercise-catalog.model';
import { ExerciseCatalogService } from '../../../../core/services/exercise-catalog.service';
import { FcIconComponent } from '../../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'fc-exercise-substitute-control',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, FcIconComponent],
  template: `
    <div class="sub-bar">
      @if (isSubstituted()) {
        <div class="sub-active-pill">
          <fc-icon name="zap" [size]="13" aria-hidden="true"></fc-icon>
          <span class="sub-active-text">
            Sustituido solo hoy (plan: {{ originalExerciseName() }})
          </span>
        </div>
        <div class="sub-actions">
          <button
            type="button"
            class="sub-btn"
            (click)="openModal()"
            aria-label="Cambiar ejercicio sustituto"
          >
            <fc-icon name="search" [size]="13" aria-hidden="true"></fc-icon>
            <span>Cambiar</span>
          </button>
          <button
            type="button"
            class="sub-btn sub-btn-restore"
            (click)="restored.emit()"
            aria-label="Restaurar ejercicio original de la rutina"
          >
            <fc-icon name="rotate-ccw" [size]="13" aria-hidden="true"></fc-icon>
            <span>Restaurar</span>
          </button>
        </div>
      } @else {
        <button
          type="button"
          class="sub-btn"
          (click)="openModal()"
          aria-label="Sustituir ejercicio solo para la sesión de hoy"
        >
          <fc-icon name="rotate-ccw" [size]="13" aria-hidden="true"></fc-icon>
          <span>Cambiar ejercicio hoy</span>
        </button>
      }
    </div>

    @if (isOpen()) {
      <div
        class="sub-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sub-modal-title"
        (click)="closeModal()"
      >
        <div class="sub-modal" (click)="$event.stopPropagation()">
          <header class="sub-modal-header">
            <div class="sub-modal-title-wrap">
              <h3 id="sub-modal-title" class="sub-modal-title">Sustituir ejercicio hoy</h3>
              <p class="sub-modal-subtitle">
                Solo aplica a esta sesión · No modifica tu rutina pautada
              </p>
            </div>
            <button
              type="button"
              class="sub-close-btn"
              (click)="closeModal()"
              aria-label="Cerrar selector de sustitución"
            >
              <fc-icon name="x" [size]="18" aria-hidden="true"></fc-icon>
            </button>
          </header>

          <div class="sub-search-wrap">
            <fc-icon name="search" [size]="16" class="sub-search-icon" aria-hidden="true"></fc-icon>
            <input
              type="search"
              class="sub-search-input"
              placeholder="Buscar en catálogo (ej. Press mancuernas, Prensa...)"
              [ngModel]="query()"
              (ngModelChange)="query.set($event)"
              aria-label="Buscar ejercicio sustituto en el catálogo"
              autofocus
            />
          </div>

          <div class="sub-results" role="listbox" aria-label="Ejercicios disponibles del catálogo">
            @if (catalogSvc.loading() && results().length === 0) {
              <p class="sub-state-msg">Cargando catálogo de ejercicios...</p>
            } @else if (results().length === 0) {
              <p class="sub-state-msg">No se encontraron ejercicios con "{{ query() }}".</p>
            } @else {
              @for (item of results(); track item.id) {
                <button
                  type="button"
                  role="option"
                  class="sub-option-btn"
                  [class.is-current]="item.id === currentCatalogId()"
                  [attr.aria-selected]="item.id === currentCatalogId() ? 'true' : 'false'"
                  (click)="selectExercise(item)"
                >
                  <div class="sub-option-main">
                    <span class="sub-option-name">{{ item.name }}</span>
                    @if (item.muscleGroup || item.equipment) {
                      <span class="sub-option-meta">
                        {{ item.muscleGroup }}
                        @if (item.muscleGroup && item.equipment) { · }
                        {{ item.equipment }}
                      </span>
                    }
                  </div>
                  @if (item.id === currentCatalogId()) {
                    <span class="sub-current-badge">Actual</span>
                  } @else {
                    <fc-icon name="chevron-right" [size]="16" class="sub-arrow" aria-hidden="true"></fc-icon>
                  }
                </button>
              }
            }
          </div>

          @if (isSubstituted()) {
            <footer class="sub-modal-footer">
              <button
                type="button"
                class="sub-footer-restore"
                (click)="restoreAndClose()"
              >
                <fc-icon name="rotate-ccw" [size]="15" aria-hidden="true"></fc-icon>
                <span>Volver a {{ originalExerciseName() }}</span>
              </button>
            </footer>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    .sub-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .sub-active-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: var(--radius-full);
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      max-width: 100%;
    }

    .sub-active-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sub-actions {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1-5);
    }

    .sub-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 36px;
      padding: 6px 12px;
      border-radius: var(--radius-full);
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text-muted);
      font-family: inherit;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
      transition: background var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
    }

    .sub-btn-restore {
      color: var(--accent-text);
      border-color: var(--accent-text);
    }

    @media (hover: hover) {
      .sub-btn:hover {
        background: var(--surface-hover);
        color: var(--text);
      }
    }

    .sub-btn:focus-visible,
    .sub-close-btn:focus-visible,
    .sub-option-btn:focus-visible,
    .sub-footer-restore:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .sub-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(0, 0, 0, 0.65);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: var(--space-3);
      box-sizing: border-box;
    }

    @media (min-width: 640px) {
      .sub-modal-backdrop {
        align-items: center;
      }
    }

    .sub-modal {
      width: 100%;
      max-width: 500px;
      max-height: 82vh;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-xl, 18px);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: var(--shadow-lg);
    }

    .sub-modal-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-4);
      border-bottom: 1px solid var(--border);
    }

    .sub-modal-title-wrap {
      min-width: 0;
    }

    .sub-modal-title {
      margin: 0;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-bold);
      color: var(--text);
    }

    .sub-modal-subtitle {
      margin: 4px 0 0;
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
    }

    .sub-close-btn {
      min-width: 40px;
      min-height: 40px;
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

    .sub-search-wrap {
      position: relative;
      padding: var(--space-3) var(--space-4);
      border-bottom: 1px solid var(--border);
    }

    .sub-search-icon {
      position: absolute;
      left: calc(var(--space-4) + 12px);
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-subtle);
      pointer-events: none;
    }

    .sub-search-input {
      width: 100%;
      min-height: 44px;
      padding: 8px 12px 8px 38px;
      box-sizing: border-box;
      border-radius: var(--radius-md);
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-family: inherit;
      font-size: var(--font-size-sm);
    }

    .sub-search-input:focus {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      border-color: var(--border-focus);
    }

    .sub-results {
      flex: 1;
      overflow-y: auto;
      padding: var(--space-2) var(--space-3);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .sub-state-msg {
      text-align: center;
      padding: var(--space-6) var(--space-4);
      font-size: var(--font-size-sm);
      color: var(--text-subtle);
      margin: 0;
    }

    .sub-option-btn {
      width: 100%;
      min-height: 52px;
      padding: var(--space-2-5) var(--space-3);
      border-radius: var(--radius-md);
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-family: inherit;
      text-align: left;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      cursor: pointer;
      box-sizing: border-box;
    }

    .sub-option-btn.is-current {
      border-color: var(--accent-text);
      background: var(--badge-accent-bg);
    }

    @media (hover: hover) {
      .sub-option-btn:hover {
        background: var(--surface-hover);
      }
    }

    .sub-option-main {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .sub-option-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text);
    }

    .sub-option-meta {
      font-size: var(--font-size-xs);
      color: var(--text-subtle);
    }

    .sub-current-badge {
      font-size: 11px;
      font-weight: var(--font-weight-bold);
      color: var(--badge-accent-text);
      flex-shrink: 0;
    }

    .sub-arrow {
      color: var(--text-subtle);
      flex-shrink: 0;
    }

    .sub-modal-footer {
      padding: var(--space-3) var(--space-4);
      border-top: 1px solid var(--border);
      background: var(--surface-2);
    }

    .sub-footer-restore {
      width: 100%;
      min-height: 44px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-family: inherit;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
    }
  `],
})
export class ExerciseSubstituteControlComponent {
  catalogSvc = inject(ExerciseCatalogService);

  originalExerciseName = input.required<string>();
  currentCatalogId = input<string | null>(null);
  isSubstituted = input<boolean>(false);

  selected = output<CatalogExercise>();
  restored = output<void>();

  isOpen = signal(false);
  query = signal('');

  results = computed(() => {
    // Depender de catalogSvc.exercises() para reaccionar cuando termine de cargar
    this.catalogSvc.exercises();
    return this.catalogSvc.search(this.query(), 30);
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) {
      this.closeModal();
    }
  }

  async openModal(): Promise<void> {
    this.query.set('');
    this.isOpen.set(true);
    await this.catalogSvc.load();
  }

  closeModal(): void {
    this.isOpen.set(false);
  }

  selectExercise(item: CatalogExercise): void {
    this.selected.emit(item);
    this.closeModal();
  }

  restoreAndClose(): void {
    this.restored.emit();
    this.closeModal();
  }
}

