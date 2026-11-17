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
      width: 100vw;
      height: 100vh;
      background: rgba(0,0,0,0.8);
      backdrop-filter: blur(4px);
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
      background: var(--surface, #0f172a);
      border: 1px solid var(--border, rgba(255,255,255,0.08));
      width: 100%;
      max-width: 600px;
      margin: 0 auto;
      max-height: 85vh;
      border-radius: 24px 24px 0 0;
      display: flex;
      flex-direction: column;
      animation: slideUp 0.3s ease-out;
    }
    @keyframes slideUp {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }
    .modal-header {
      padding: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .modal-header h3 {
      margin: 0;
      font-size: 18px;
      color: white;
    }
    .close-btn {
      background: none;
      border: none;
      color: #94a3b8;
      font-size: 24px;
      cursor: pointer;
    }
    .modal-body {
      padding: 16px;
      overflow-y: auto;
      flex: 1;
    }
    .exercise-group {
      margin-bottom: 24px;
    }
    .ex-name {
      color: #93c5fd;
      margin: 0 0 12px 0;
      font-size: 15px;
    }
    .sets-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    
    /* Swipe to delete styles */
    .set-row-wrapper {
      position: relative;
      overflow: hidden;
      border-radius: 12px;
      background: #ef4444; /* Rojo de fondo para el delete */
    }
    .delete-bg {
      position: absolute;
      top: 0; right: 0; bottom: 0; left: 0;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding-right: 20px;
      color: white;
      font-weight: bold;
    }
    .set-row {
      position: relative;
      background: rgba(30, 41, 59, 1);
      width: 100%;
      border: 1px solid rgba(255,255,255,0.05);
      border-radius: 12px;
      padding: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: white;
      transition: transform 0.2s ease-out;
      cursor: pointer;
    }
    .set-row.swiping {
      transition: none; /* Disable transition while finger is moving */
    }
    .set-num {
      color: #94a3b8;
      font-size: 13px;
      width: 60px;
      text-align: left;
    }
    .set-val {
      font-size: 16px;
      font-weight: bold;
      flex: 1;
      text-align: center;
    }
    .edit-icon {
      font-size: 14px;
      opacity: 0.5;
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
