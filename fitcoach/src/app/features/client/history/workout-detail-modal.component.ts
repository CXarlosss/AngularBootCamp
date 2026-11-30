import { Component, Input, Output, EventEmitter, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkoutLog, SetLog } from '../../../core/models/workout-log.model';
import { SetEditorComponent } from './set-editor.component';
import { WorkoutStore } from '../../../state/workout.store';
import { FcIconComponent } from '../../../shared/components/icon/fc-icon.component';

@Component({
  selector: 'app-workout-detail-modal',
  standalone: true,
  imports: [CommonModule, SetEditorComponent, FcIconComponent],
  template: `
    <button type="button" class="modal-backdrop" (click)="close.emit()" aria-label="Cerrar modal"></button>
    <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="modal-detail-title">
      <div class="modal-header">
        <h3 id="modal-detail-title">Detalle del Entrenamiento</h3>
        <button type="button" class="close-btn" (click)="close.emit()" aria-label="Cerrar modal">
          <fc-icon name="x" [size]="18" aria-hidden="true"></fc-icon>
        </button>
      </div>
      
      <div class="modal-body">
        @for (ex of getGroupedSets(); track ex.exerciseId) {
          <div class="exercise-group">
            <h4 class="ex-name">{{ ex.exerciseName }}</h4>
            <div class="sets-list">
              @for (set of ex.sets; track set.id) {
                <!-- Swipe to delete wrapper -->
                <div class="set-row-wrapper" 
                     (touchstart)="onTouchStart($event, set.id)"
                     (touchmove)="onTouchMove($event, set.id)"
                     (touchend)="onTouchEnd(set.id)">
                  
                  <div class="delete-bg">
                    <span>Borrar</span>
                  </div>
                  
                  <button class="set-row" 
                          type="button"
                          [style.transform]="'translateX(' + getSwipeOffset(set.id) + 'px)'"
                          [class.swiping]="swipingId === set.id"
                          (click)="editSet(set)">
                    <span class="set-num">Serie {{ set.setNumber }}</span>
                    <span class="set-val">{{ set.weightKg }} kg</span>
                    <span class="set-val">{{ set.repsDone }} reps</span>
                    <fc-icon name="edit" [size]="14" class="edit-icon" aria-hidden="true"></fc-icon>
                  </button>
                  
                </div>
              }
            </div>
          </div>
        }
      </div>
    </div>

    @if (editingSet) {
      <app-set-editor 
        [set]="editingSet"
        (save)="onSaveSet($event)"
        (close)="editingSet = null"
      />
    }
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      background: rgba(8, 10, 15, 0.72);
      backdrop-filter: blur(8px);
      z-index: 1000;
      border: none;
      cursor: default;
    }
    .modal-content {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 1001;
      background: var(--surface);
      border-top: 1px solid var(--border);
      width: 100%;
      max-width: 600px;
      margin: 0 auto;
      max-height: 88dvh;
      border-radius: var(--radius-lg) var(--radius-lg) 0 0;
      display: flex;
      flex-direction: column;
      box-shadow: var(--shadow-lg);
      padding-bottom: env(safe-area-inset-bottom, 0px);
      box-sizing: border-box;
      animation: slideUp var(--duration-slow) var(--ease-out);
    }
    @media (min-width: 640px) {
      .modal-content {
        bottom: auto;
        top: 50%;
        transform: translateY(-50%);
        border: 1px solid var(--border);
        border-radius: var(--radius-lg);
        animation: fadeIn var(--duration-fast) var(--ease-out);
      }
    }
    @keyframes slideUp {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .modal-header {
      padding: var(--space-4) var(--space-5);
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--border);
    }
    .modal-header h3 {
      margin: 0;
      font-size: var(--font-size-lg);
      color: var(--text);
    }
    .close-btn {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      color: var(--text-muted);
      min-width: var(--touch-target-min, 44px);
      min-height: var(--touch-target-min, 44px);
      width: var(--touch-target-min, 44px);
      height: var(--touch-target-min, 44px);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .close-btn:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }
    .modal-body {
      padding: var(--space-4) var(--space-5);
      overflow-y: auto;
      flex: 1;
    }
    .exercise-group {
      margin-bottom: var(--space-5);
    }
    .ex-name {
      color: var(--accent-text);
      margin: 0 0 var(--space-3) 0;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-bold);
    }
    .sets-list {
      display: flex;
      flex-direction: column;
      gap: var(--touch-target-gap, 8px);
    }
    .set-row-wrapper {
      position: relative;
      overflow: hidden;
      border-radius: var(--radius-md);
      background: var(--danger);
    }
    .delete-bg {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding-right: var(--space-5);
      color: var(--danger-contrast);
      font-weight: var(--font-weight-bold);
    }
    .set-row {
      position: relative;
      background: var(--surface-2);
      width: 100%;
      min-height: var(--touch-target-min, 44px);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: var(--space-3) var(--space-4);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-2);
      color: var(--text);
      font-family: inherit;
      transition: transform var(--duration-fast) var(--ease-out);
      cursor: pointer;
      box-sizing: border-box;
    }
    .set-row:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: -2px;
    }
    .set-row.swiping {
      transition: none;
    }
    .set-num {
      color: var(--text-subtle);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      min-width: 56px;
      text-align: left;
    }
    .set-val {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-bold);
      font-variant-numeric: tabular-nums;
      flex: 1;
      text-align: center;
    }
    .edit-icon {
      color: var(--text-subtle);
      flex-shrink: 0;
    }
    @media (prefers-reduced-motion: reduce) {
      .modal-content,
      .set-row {
        animation: none !important;
        transition: none !important;
      }
    }
  `]
})
export class WorkoutDetailModalComponent {
  @Input({ required: true }) log!: WorkoutLog;
  @Output() close = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscape() {
    this.close.emit();
  }

  store = inject(WorkoutStore);

  editingSet: SetLog | null = null;

  // Swipe logic
  private touchStartX = 0;
  swipingId: string | null = null;
  swipeOffsets: Record<string, number> = {};

  getGroupedSets() {
    const freshLog = this.store.history().find(l => l.id === this.log.id) || this.log;

    const groups: Record<string, { exerciseId: string, exerciseName: string, sets: SetLog[] }> = {};
    for (const set of freshLog.sets) {
      if (!groups[set.exerciseId]) {
        groups[set.exerciseId] = {
          exerciseId: set.exerciseId,
          exerciseName: set.exerciseName,
          sets: []
        };
      }
      groups[set.exerciseId].sets.push(set);
    }
    return Object.values(groups);
  }

  editSet(set: SetLog) {
    this.editingSet = set;
  }

  onSaveSet(data: { weightKg: number, repsDone: number }) {
    if (this.editingSet) {
      this.store.editCompletedSet(this.log.id, this.editingSet.id, data.weightKg, data.repsDone);
    }
    this.editingSet = null;
  }

  onTouchStart(event: TouchEvent, setId: string) {
    this.touchStartX = event.touches[0].clientX;
    this.swipingId = setId;
    this.swipeOffsets[setId] = 0;
  }

  onTouchMove(event: TouchEvent, setId: string) {
    if (this.swipingId !== setId) return;
    const touch = event.touches[0];
    const diff = touch.clientX - this.touchStartX;
    if (diff < 0) {
      this.swipeOffsets[setId] = Math.max(diff, -100); 
    }
  }

  onTouchEnd(setId: string) {
    if (this.swipingId !== setId) return;
    this.swipingId = null;
    
    if (this.swipeOffsets[setId] < -70) {
      this.store.deleteCompletedSet(this.log.id, setId);
      this.swipeOffsets[setId] = 0;
    } else {
      this.swipeOffsets[setId] = 0;
    }
  }

  getSwipeOffset(setId: string): number {
    return this.swipeOffsets[setId] || 0;
  }
}
