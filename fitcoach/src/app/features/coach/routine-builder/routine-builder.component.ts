import {
  Component, inject, signal, computed,
  ChangeDetectionStrategy, OnInit, ElementRef, ViewChild, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RoutineStore } from '../../../state/routine.store';
import { AuthService } from '../../../core/auth/auth.service';
import { ExerciseRowComponent } from './exercise-row.component';
import { AssignModalComponent } from './assign-modal.component';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';
import { Routine } from '../../../core/models/routine.model';
import { CatalogExercise } from '../../../core/models/exercise-catalog.model';
import { ExerciseCatalogService } from '../../../core/services/exercise-catalog.service';

@Component({
  selector: 'fc-routine-builder',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, ExerciseRowComponent, AssignModalComponent, FcIconComponent],
  template: `
    <div class="routine-builder">
      <!-- ── Cabecera principal con acción primaria clara ── -->
      <header class="builder-topbar">
        <div class="topbar-title-group">
          <h1 class="builder-title">Constructor de rutinas</h1>
          <p class="builder-subtitle tabular-nums">
            {{ store.draft()?.days?.length ?? 0 }} días · {{ store.totalExercises() }} ejercicios
          </p>
        </div>

        <div class="topbar-actions">
          <button
            type="button"
            class="btn-secondary"
            (click)="store.saveAsTemplate()"
            [disabled]="!store.isValid() || store.saving()"
          >
            {{ store.saving() ? 'Guardando...' : 'Guardar plantilla' }}
          </button>
          <button
            #assignTrigger
            type="button"
            class="btn-primary"
            (click)="openAssignModal()"
            [disabled]="!store.isValid()"
          >
            <fc-icon name="check" [size]="18" aria-hidden="true"></fc-icon>
            <span>Guardar y asignar</span>
          </button>
        </div>
      </header>

      <div class="builder-layout">
        <!-- ── Panel de configuración y biblioteca (columna sticky en escritorio >= 1024px) ── -->
        <aside class="builder-sidebar" aria-label="Configuración de la rutina">
          <section class="sidebar-card">
            <h2 class="section-title">Detalles del programa</h2>

            <div class="meta-fields">
              <div class="field-group">
                <label class="field-label" for="routine-name">Nombre de la rutina</label>
                <input
                  id="routine-name"
                  type="text"
                  autocomplete="off"
                  placeholder="Ej: Fuerza e Hipertrofia 4 días"
                  [value]="store.draft()?.name ?? ''"
                  (input)="store.updateDraftField('name', $any($event.target).value)"
                  class="field-input"
                />
              </div>

              <div class="field-group">
                <label class="field-label" for="routine-goal">Objetivo principal</label>
                <select
                  id="routine-goal"
                  [value]="store.draft()?.goal ?? 'hypertrophy'"
                  (change)="store.updateDraftField('goal', $any($event.target).value)"
                  class="field-select"
                >
                  <option value="hypertrophy">Hipertrofia</option>
                  <option value="strength">Fuerza</option>
                  <option value="weight_loss">Pérdida de peso</option>
                  <option value="mobility">Movilidad</option>
                </select>
              </div>
            </div>

            <div class="stats-box tabular-nums">
              <div class="stat">
                <span class="stat-val">{{ store.draft()?.days?.length ?? 0 }}</span>
                <span class="stat-lbl">días</span>
              </div>
              <div class="stat-divider" aria-hidden="true"></div>
              <div class="stat">
                <span class="stat-val">{{ store.totalExercises() }}</span>
                <span class="stat-lbl">ejercicios</span>
              </div>
            </div>

            <div class="templates-block">
              <span class="field-label">Cargar plantilla guardada</span>
              @if (store.loading()) {
                <div class="templates-skeleton" aria-hidden="true"></div>
              } @else if (store.templates().length > 0) {
                <div class="templates-list">
                  @for (tpl of store.templates(); track tpl.id) {
                    <button
                      type="button"
                      class="template-chip"
                      (click)="loadTemplate(tpl)"
                    >
                      <fc-icon name="clipboard-list" [size]="15" aria-hidden="true"></fc-icon>
                      <span>{{ tpl.name }}</span>
                    </button>
                  }
                </div>
              } @else {
                <p class="templates-empty">Aún no tienes plantillas guardadas</p>
              }
            </div>
          </section>

          <!-- Biblioteca inline (visible en escritorio >= 1024px) -->
          <section class="sidebar-card desktop-library-card" aria-label="Biblioteca de ejercicios">
            <h2 class="section-title">Biblioteca rápida</h2>
            <label class="sr-only" for="routine-lib-search">Buscar ejercicio en biblioteca</label>
            <input
              id="routine-lib-search"
              type="search"
              inputmode="search"
              placeholder="Buscar ejercicio..."
              [ngModel]="exerciseSearch()"
              (ngModelChange)="exerciseSearch.set($event)"
              class="field-input"
            />
            <div class="exercise-library">
              @for (ex of filteredLibrary(); track ex.id) {
                <button
                  type="button"
                  class="library-item"
                  (click)="addFromCatalogItem(ex)"
                  [disabled]="!store.activeDay()"
                >
                  <fc-icon name="plus" [size]="14" aria-hidden="true"></fc-icon>
                  <span>{{ ex.name }}</span>
                </button>
              }
              @if (canQuickCreateLibrary()) {
                <button
                  type="button"
                  class="library-item library-create-btn"
                  (click)="createAndAddExercise(exerciseSearch(), true)"
                  [disabled]="!store.activeDay() || creatingExercise()"
                >
                  <fc-icon name="plus" [size]="14" aria-hidden="true"></fc-icon>
                  <span>Crear "{{ exerciseSearch().trim() }}"</span>
                </button>
              }
            </div>
          </section>
        </aside>

        <!-- ── Área principal: selector de días y tarjetas de ejercicios ── -->
        <section class="builder-main" aria-label="Editor de días y ejercicios">
          <!-- Barra de días: role="tablist" con hijos directos role="tab" únicamente -->
          <div class="days-bar">
            <div class="days-tabs" role="tablist" aria-label="Días de entrenamiento">
              @for (day of store.draft()?.days ?? []; track day.id; let i = $index) {
                <button
                  type="button"
                  role="tab"
                  [id]="'day-tab-' + day.id"
                  class="day-tab-btn"
                  [class.active]="store.activeDayIndex() === i"
                  [attr.aria-selected]="store.activeDayIndex() === i ? 'true' : 'false'"
                  [attr.aria-controls]="'day-panel-' + day.id"
                  [attr.tabindex]="store.activeDayIndex() === i ? 0 : -1"
                  (click)="store.setActiveDay(i)"
                  (keydown)="onDayTabKeydown($event, i)"
                >
                  <span>{{ day.label }}</span>
                  <span class="day-count tabular-nums">{{ day.exercises.length }}</span>
                </button>
              }
            </div>

            <button type="button" class="add-day" (click)="store.addDay()">
              <fc-icon name="plus" [size]="16" aria-hidden="true"></fc-icon>
              <span>Añadir día</span>
            </button>
          </div>

          <!-- Contenido del día activo -->
          @if (store.activeDay(); as day) {
            <div
              class="day-content"
              role="tabpanel"
              [id]="'day-panel-' + day.id"
              [attr.aria-labelledby]="'day-tab-' + day.id"
            >
              <div class="day-header-row">
                <div class="day-name-wrap">
                  <label class="sr-only" [for]="'day-name-' + day.id">Nombre del día</label>
                  <input
                    [id]="'day-name-' + day.id"
                    type="text"
                    class="day-name-input"
                    placeholder="Nombre del día (ej: Pecho y tríceps)"
                    [value]="day.label"
                    (change)="store.updateDayLabel(day.id, $any($event.target).value)"
                  />
                </div>

                <button
                  type="button"
                  class="remove-day-btn"
                  (click)="store.removeDay(day.id)"
                  [attr.aria-label]="'Eliminar día ' + day.label"
                >
                  <fc-icon name="trash-2" [size]="16" aria-hidden="true"></fc-icon>
                  <span>Eliminar día</span>
                </button>
              </div>

              <!-- Lista de ejercicios -->
              @if (day.exercises.length === 0) {
                <div class="empty-day">
                  <p>Este día aún no tiene ejercicios.</p>
                  <span>Añade uno desde la biblioteca o escríbelo abajo.</span>
                </div>
              } @else {
                <div class="exercises-stack">
                  @for (ex of day.exercises; track ex.id; let i = $index; let last = $last) {
                    <fc-exercise-row
                      [exercise]="ex"
                      [index]="i"
                      [isLast]="last"
                      (updated)="store.updateExercise(day.id, ex.id, $event)"
                      (removed)="store.removeExercise(day.id, ex.id)"
                      (moved)="moveExercise(day.id, i, $event)"
                    />
                  }
                </div>
              }

              <!-- Autocomplete del catálogo + creación rápida personalizada -->
              <div class="add-exercise-bar">
                <div class="autocomplete-wrap">
                  <div class="add-exercise-row">
                    <label class="sr-only" [for]="'custom-ex-' + day.id">Buscar o crear ejercicio</label>
                    <input
                      #customExInput
                      [id]="'custom-ex-' + day.id"
                      type="text"
                      role="combobox"
                      aria-autocomplete="list"
                      [attr.aria-expanded]="showAutocomplete()"
                      [attr.aria-controls]="'ex-autocomplete-list-' + day.id"
                      autocomplete="off"
                      placeholder="Buscar ejercicio en catálogo o crear uno nuevo..."
                      class="field-input custom-ex-input"
                      [ngModel]="autocompleteQuery()"
                      (ngModelChange)="onAutocompleteInput($event)"
                      (focus)="showAutocomplete.set(true)"
                      (blur)="onAutocompleteBlur()"
                      (keydown.enter)="addFromAutocompleteEnter(day.id)"
                      (keydown.escape)="showAutocomplete.set(false)"
                    />
                    <button
                      type="button"
                      class="btn-add"
                      [disabled]="!autocompleteQuery().trim() || creatingExercise()"
                      (click)="addFromAutocompleteEnter(day.id)"
                    >
                      <fc-icon name="plus" [size]="16" aria-hidden="true"></fc-icon>
                      <span>{{ creatingExercise() ? 'Creando...' : 'Añadir' }}</span>
                    </button>
                  </div>

                  @if (showAutocomplete() && (autocompleteMatches().length > 0 || canQuickCreateAutocomplete())) {
                    <ul
                      [id]="'ex-autocomplete-list-' + day.id"
                      class="autocomplete-dropdown"
                      role="listbox"
                      aria-label="Sugerencias del catálogo de ejercicios"
                    >
                      @for (ex of autocompleteMatches(); track ex.id) {
                        <li role="option">
                          <button
                            type="button"
                            class="autocomplete-option"
                            (mousedown)="$event.preventDefault()"
                            (click)="selectAutocompleteItem(day.id, ex)"
                          >
                            <span class="autocomplete-name">{{ ex.name }}</span>
                            @if (ex.muscleGroup) {
                              <span class="autocomplete-meta">{{ ex.muscleGroup }}</span>
                            }
                          </button>
                        </li>
                      }
                      @if (canQuickCreateAutocomplete()) {
                        <li role="option">
                          <button
                            type="button"
                            class="autocomplete-option autocomplete-create"
                            [disabled]="creatingExercise()"
                            (mousedown)="$event.preventDefault()"
                            (click)="createAndAddExercise(autocompleteQuery(), false, day.id)"
                          >
                            <fc-icon name="plus" [size]="15" aria-hidden="true"></fc-icon>
                            <span>Crear ejercicio personalizado "{{ autocompleteQuery().trim() }}"</span>
                          </button>
                        </li>
                      }
                    </ul>
                  }
                </div>

                <button
                  #catalogTrigger
                  type="button"
                  class="btn-open-catalog"
                  (click)="openCatalogModal()"
                >
                  <fc-icon name="search" [size]="16" aria-hidden="true"></fc-icon>
                  <span>Explorar biblioteca de ejercicios</span>
                </button>
              </div>
            </div>
          } @else {
            <div class="empty-state">
              <fc-icon name="calendar" [size]="36" aria-hidden="true"></fc-icon>
              <p>Añade un día de entrenamiento para empezar a construir la rutina.</p>
              <button type="button" class="btn-primary inline-cta" (click)="store.addDay()">
                <fc-icon name="plus" [size]="18" aria-hidden="true"></fc-icon>
                <span>Añadir primer día</span>
              </button>
            </div>
          }
        </section>
      </div>
    </div>

    <!-- Bottom Sheet / Modal de Biblioteca de Ejercicios (móvil/tablet) -->
    @if (showCatalogModal()) {
      <div class="catalog-backdrop">
        <button
          type="button"
          class="catalog-backdrop-btn"
          (click)="closeCatalogModal()"
          aria-label="Cerrar biblioteca de ejercicios"
        ></button>

        <div
          #catalogDialog
          class="catalog-sheet"
          role="dialog"
          aria-modal="true"
          aria-labelledby="catalog-modal-title"
          tabindex="-1"
        >
          <div class="catalog-header">
            <h2 id="catalog-modal-title" class="catalog-title">Biblioteca de ejercicios</h2>
            <button
              type="button"
              class="catalog-close-btn"
              (click)="closeCatalogModal()"
              aria-label="Cerrar biblioteca"
            >
              <fc-icon name="x" [size]="18" aria-hidden="true"></fc-icon>
            </button>
          </div>

          <label class="sr-only" for="catalog-sheet-search">Buscar en biblioteca</label>
          <input
            id="catalog-sheet-search"
            type="search"
            inputmode="search"
            placeholder="Buscar ejercicio..."
            [ngModel]="exerciseSearch()"
            (ngModelChange)="exerciseSearch.set($event)"
            class="field-input"
          />

          <div class="catalog-grid">
            @for (ex of filteredLibrary(); track ex.id) {
              <button
                type="button"
                class="library-item"
                (click)="addFromCatalogModalItem(ex)"
              >
                <fc-icon name="plus" [size]="15" aria-hidden="true"></fc-icon>
                <span>{{ ex.name }}</span>
              </button>
            }
            @if (canQuickCreateLibrary()) {
              <button
                type="button"
                class="library-item library-create-btn"
                [disabled]="creatingExercise()"
                (click)="createAndAddExercise(exerciseSearch(), true)"
              >
                <fc-icon name="plus" [size]="15" aria-hidden="true"></fc-icon>
                <span>Crear "{{ exerciseSearch().trim() }}"</span>
              </button>
            }
          </div>
        </div>
      </div>
    }

    <!-- Modal de asignación -->
    @if (showAssignModal()) {
      <fc-assign-modal
        (confirmed)="onAssign($event)"
        (cancelled)="closeAssignModal()"
      />
    }
  `,
  styleUrl: './routine-builder.component.css'
})
export class RoutineBuilderComponent implements OnInit {
  store      = inject(RoutineStore);
  auth       = inject(AuthService);
  router     = inject(Router);
  catalogSvc = inject(ExerciseCatalogService);

  @ViewChild('assignTrigger') assignTrigger?: ElementRef<HTMLButtonElement>;
  @ViewChild('catalogTrigger') catalogTrigger?: ElementRef<HTMLButtonElement>;
  @ViewChild('catalogDialog') catalogDialog?: ElementRef<HTMLElement>;

  showAssignModal   = signal(false);
  showCatalogModal  = signal(false);
  exerciseSearch    = signal('');
  autocompleteQuery = signal('');
  showAutocomplete  = signal(false);
  creatingExercise  = signal(false);

  filteredLibrary = computed(() => {
    const q = this.exerciseSearch();
    return this.catalogSvc.search(q, q.trim() ? 14 : 10);
  });

  autocompleteMatches = computed(() => {
    const q = this.autocompleteQuery();
    return this.catalogSvc.search(q, 8);
  });

  canQuickCreateLibrary = computed(() => {
    const q = this.exerciseSearch().trim();
    return q.length >= 2 && !this.catalogSvc.findExactMatch(q);
  });

  canQuickCreateAutocomplete = computed(() => {
    const q = this.autocompleteQuery().trim();
    return q.length >= 2 && !this.catalogSvc.findExactMatch(q);
  });

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.showCatalogModal()) return;
    if (event.key === 'Escape') {
      this.closeCatalogModal();
      return;
    }
    if (event.key === 'Tab' && this.catalogDialog) {
      const focusables = this.catalogDialog.nativeElement.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables.length) return;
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

  ngOnInit(): void {
    const coachId = this.auth.profile()?.id;
    if (coachId) {
      this.store.newDraft(coachId);
      this.store.loadTemplates(coachId);
    }
    void this.catalogSvc.load();
  }

  loadTemplate(template: Routine): void {
    this.store.loadDraftFromTemplate(template);
  }

  addFromCatalogItem(ex: CatalogExercise): void {
    const day = this.store.activeDay();
    if (day) this.store.addExercise(day.id, ex.name, ex.id);
  }

  addFromCatalogModalItem(ex: CatalogExercise): void {
    this.addFromCatalogItem(ex);
    this.closeCatalogModal();
  }

  onAutocompleteInput(value: string): void {
    this.autocompleteQuery.set(value);
    this.showAutocomplete.set(true);
  }

  onAutocompleteBlur(): void {
    setTimeout(() => this.showAutocomplete.set(false), 150);
  }

  selectAutocompleteItem(dayId: string, ex: CatalogExercise): void {
    this.store.addExercise(dayId, ex.name, ex.id);
    this.autocompleteQuery.set('');
    this.showAutocomplete.set(false);
  }

  async addFromAutocompleteEnter(dayId: string): Promise<void> {
    const query = this.autocompleteQuery().trim();
    if (!query || this.creatingExercise()) return;

    const exact = this.catalogSvc.findExactMatch(query);
    if (exact) {
      this.selectAutocompleteItem(dayId, exact);
      return;
    }

    await this.createAndAddExercise(query, false, dayId);
  }

  async createAndAddExercise(rawName: string, closeModal = false, targetDayId?: string): Promise<void> {
    const cleanName = rawName.trim().replace(/\s+/g, ' ');
    const dayId = targetDayId ?? this.store.activeDay()?.id;
    const coachId = this.auth.profile()?.id;
    if (!cleanName || !dayId || this.creatingExercise()) return;

    this.creatingExercise.set(true);
    try {
      if (coachId) {
        const created = await this.catalogSvc.createCustomExercise(cleanName, coachId);
        this.store.addExercise(dayId, created.name, created.id);
      } else {
        this.store.addExercise(dayId, cleanName, null);
      }
    } catch (e) {
      console.error('[RoutineBuilder] Error creando ejercicio personalizado:', e);
      // Fallback para no bloquear al coach si falla la red
      this.store.addExercise(dayId, cleanName, null);
    } finally {
      this.creatingExercise.set(false);
      this.autocompleteQuery.set('');
      this.showAutocomplete.set(false);
      if (closeModal) {
        this.exerciseSearch.set('');
        this.closeCatalogModal();
      }
    }
  }

  moveExercise(dayId: string, fromIndex: number, direction: -1 | 1): void {
    const day = this.store.draft()?.days.find(d => d.id === dayId);
    if (!day) return;
    const toIndex = fromIndex + direction;
    if (toIndex < 0 || toIndex >= day.exercises.length) return;
    const reordered = [...day.exercises];
    const [item] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, item);
    this.store.reorderExercises(dayId, reordered);
  }

  onDayTabKeydown(event: KeyboardEvent, currentIndex: number): void {
    const days = this.store.draft()?.days ?? [];
    if (days.length <= 1) return;
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % days.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + days.length) % days.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = days.length - 1;
    if (nextIndex === -1) return;
    event.preventDefault();
    this.store.setActiveDay(nextIndex);
    const targetDay = days[nextIndex];
    if (targetDay) {
      document.getElementById(`day-tab-${targetDay.id}`)?.focus();
    }
  }

  openAssignModal(): void {
    this.showAssignModal.set(true);
  }

  closeAssignModal(): void {
    this.showAssignModal.set(false);
    setTimeout(() => this.assignTrigger?.nativeElement.focus());
  }

  openCatalogModal(): void {
    this.showCatalogModal.set(true);
    setTimeout(() => this.catalogDialog?.nativeElement.focus());
  }

  closeCatalogModal(): void {
    this.showCatalogModal.set(false);
    setTimeout(() => this.catalogTrigger?.nativeElement.focus());
  }

  async onAssign(clientIds: string[]): Promise<void> {
    this.showAssignModal.set(false);
    await this.store.saveAndAssign(clientIds);
    this.router.navigate(['/coach/clients']);
  }
}
