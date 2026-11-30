// src/app/shared/components/unlock-celebration/unlock-celebration.component.ts

import {
  Component,
  DestroyRef,
  ElementRef,
  ViewChild,
  inject,
  effect,
  HostListener,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';
import { UnlockCelebrationService, UnlockItem } from '../../services/unlock-celebration/unlock-celebration.service';
import { FcIconComponent } from '../icon/fc-icon.component';

@Component({
  selector: 'app-unlock-celebration',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FcIconComponent],
  template: `
    @if (svc.activeUnlock(); as item) {
      <div class="uc-overlay">
        <button type="button" class="uc-backdrop-btn" (click)="close()" aria-label="Cerrar celebración"></button>
        <!-- Canvas para el confetti -->
        <canvas #confettiCanvas class="uc-canvas" aria-hidden="true"></canvas>

        <div
          #modalEl
          class="uc-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="uc-title"
          (keydown.tab)="trapFocus($event)"
        >
          <div class="uc-header">
            <span class="uc-stars" aria-hidden="true">✨</span>
            <h2 class="uc-title" id="uc-title">¡Nuevo desbloqueo!</h2>
          </div>

          <!-- Item Animado -->
          <div class="uc-item-wrap" aria-hidden="true">
            <div class="uc-item-ring"></div>
            <div class="uc-item-preview">
              <span class="uc-emoji">{{ item.emoji }}</span>
            </div>
          </div>

          <div class="uc-info">
            <span class="uc-rarity" [attr.data-rarity]="item.rarity || 'common'">
              {{ (item.rarity || 'nuevo') | uppercase }}
            </span>
            <h3 class="uc-item-name">{{ item.name }}</h3>
            <p class="uc-desc">{{ item.description || 'Se ha añadido a tu colección' }}</p>
          </div>

          <div class="uc-actions">
            <button #primaryBtn type="button" class="uc-btn-primary" (click)="equip()">
              <fc-icon name="palette" [size]="18" aria-hidden="true"></fc-icon>
              <span>Equipar ahora</span>
            </button>
            <button type="button" class="uc-btn-ghost" (click)="close()">
              Ver más tarde
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 10000;
    }

    .uc-overlay {
      pointer-events: auto;
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: rgba(8, 10, 15, 0.78);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: var(--space-4);
      animation: fadeIn var(--duration-normal) var(--ease-out);
    }

    .uc-backdrop-btn {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      background: transparent;
      border: none;
      cursor: default;
      padding: 0;
      margin: 0;
    }

    .uc-canvas {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    .uc-modal {
      position: relative;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      width: 100%;
      max-width: 400px;
      padding: var(--space-8) var(--space-6);
      text-align: center;
      box-shadow: var(--shadow-lg);
      animation: modalSlideUp var(--duration-slow) var(--ease-spring);
      overflow: hidden;
      box-sizing: border-box;
    }

    .uc-header {
      margin-bottom: var(--space-6);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
    }

    .uc-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-extrabold);
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--accent-text);
      margin: 0;
    }

    .uc-stars {
      font-size: var(--font-size-md);
    }

    .uc-item-wrap {
      position: relative;
      width: 136px;
      height: 136px;
      margin: 0 auto var(--space-6);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .uc-item-preview {
      width: 96px;
      height: 96px;
      background: var(--surface-2);
      border: 2px solid var(--border);
      border-radius: var(--radius-full);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: var(--shadow-md);
    }

    .uc-emoji {
      font-size: 48px;
      line-height: 1;
    }

    .uc-item-ring {
      position: absolute;
      inset: var(--space-2);
      border: 2px dashed var(--accent-text);
      border-radius: var(--radius-full);
      animation: spin 12s linear infinite;
    }

    .uc-info {
      margin-bottom: var(--space-6);
    }

    .uc-rarity {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-extrabold);
      letter-spacing: 0.08em;
      padding: var(--space-1) var(--space-3);
      border-radius: var(--radius-full);
      margin-bottom: var(--space-3);
      display: inline-block;
      background: var(--badge-accent-bg);
      color: var(--badge-accent-text);
    }

    .uc-rarity[data-rarity="legendary"] {
      background: var(--badge-warning-bg);
      color: var(--badge-warning-text);
    }

    .uc-rarity[data-rarity="rare"],
    .uc-rarity[data-rarity="epic"] {
      background: var(--badge-info-bg);
      color: var(--badge-info-text);
    }

    .uc-item-name {
      font-size: var(--font-size-fluid-2xl);
      font-weight: var(--font-weight-extrabold);
      color: var(--text);
      margin: 0 0 var(--space-2);
    }

    .uc-desc {
      font-size: var(--font-size-base);
      color: var(--text-subtle);
      line-height: var(--line-height-normal);
      margin: 0;
    }

    .uc-actions {
      display: flex;
      flex-direction: column;
      gap: var(--touch-target-gap, 8px);
    }

    .uc-btn-primary {
      min-height: var(--input-min-height, 48px);
      padding: var(--space-3) var(--space-5);
      border-radius: var(--radius-md);
      border: none;
      background: var(--accent);
      color: var(--accent-contrast);
      font-family: inherit;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-bold);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
    }

    @media (hover: hover) {
      .uc-btn-primary:hover {
        background: var(--accent-hover);
      }
      .uc-btn-ghost:hover {
        background: var(--surface-hover);
        color: var(--text);
      }
    }

    .uc-btn-primary:focus-visible,
    .uc-btn-ghost:focus-visible {
      outline: var(--focus-ring-width) solid var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    .uc-btn-ghost {
      min-height: var(--touch-target-min, 44px);
      padding: var(--space-2-5) var(--space-4);
      border-radius: var(--radius-md);
      background: transparent;
      border: 1px solid var(--border);
      color: var(--text-muted);
      font-family: inherit;
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes modalSlideUp {
      from { opacity: 0; transform: translateY(24px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    @media (prefers-reduced-motion: reduce) {
      .uc-overlay,
      .uc-modal,
      .uc-item-ring {
        animation: none !important;
      }
    }
  `]
})
export class UnlockCelebrationComponent {
  @ViewChild('confettiCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('modalEl') modalRef!: ElementRef<HTMLElement>;
  @ViewChild('primaryBtn') primaryBtnRef!: ElementRef<HTMLButtonElement>;
  svc = inject(UnlockCelebrationService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  private particles: any[] = [];
  private animationId: number | null = null;
  private wasOpen = false;
  private closedByNavigation = false;
  private queuedAcrossNavigation: UnlockItem | null = null;

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationStart || e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        if (event instanceof NavigationStart) {
          const active = this.svc.activeUnlock();
          if (active) {
            this.closedByNavigation = true;
            // En navegación imperativa (ej. completar entreno -> /client/progress)
            // encolar el desbloqueo para reabrirlo al finalizar la navegación en lugar de perderlo.
            // En popstate (botón atrás) liberar [inert] pero mantenerlo persistido para la siguiente visita.
            if (event.navigationTrigger === 'imperative') {
              this.queuedAcrossNavigation = active;
            } else {
              this.queuedAcrossNavigation = null;
            }
            this.svc.deferUntilNextVisit();
          }
        } else if (event instanceof NavigationEnd && this.queuedAcrossNavigation) {
          const queued = this.queuedAcrossNavigation;
          this.queuedAcrossNavigation = null;
          setTimeout(() => {
            if (!this.svc.activeUnlock()) {
              this.svc.celebrate(queued, null);
            }
          }, 0);
        }
      });

    effect(() => {
      const current = this.svc.activeUnlock();
      if (current) {
        this.wasOpen = true;
        this.closedByNavigation = false;
        setTimeout(() => {
          this.primaryBtnRef?.nativeElement.focus();
          this.initConfetti();
        }, 50);
      } else {
        this.stopConfetti();
        if (this.wasOpen) {
          this.wasOpen = false;
          const trigger = this.svc.consumeTrigger();
          const skipRestore = this.closedByNavigation;
          this.closedByNavigation = false;
          if (!skipRestore && trigger) {
            requestAnimationFrame(() => {
              if (trigger.isConnected) {
                trigger.focus();
              }
            });
          }
        }
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.svc.activeUnlock()) {
      this.close();
    }
  }

  trapFocus(event: Event): void {
    const kbEvent = event as KeyboardEvent;
    const modal = this.modalRef?.nativeElement;
    if (!modal) return;
    const focusables = Array.from(
      modal.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (kbEvent.shiftKey && document.activeElement === first) {
      kbEvent.preventDefault();
      last.focus();
    } else if (!kbEvent.shiftKey && document.activeElement === last) {
      kbEvent.preventDefault();
      first.focus();
    }
  }

  close() {
    this.svc.dismiss();
  }

  equip() {
    this.close();
  }

  private initConfetti() {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      return;
    }
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    this.particles = [];
    const colors = ['#10b981', '#0284c7', '#d97706', '#059669'];

    for (let i = 0; i < 80; i++) {
      this.particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        speed: Math.random() * 3 + 2,
        angle: Math.random() * 6.28,
        rotation: Math.random() * 0.2 - 0.1
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      this.particles.forEach(p => {
        p.y += p.speed;
        p.x += Math.sin(p.angle) * 2;
        p.angle += p.rotation;

        if (p.y > canvas.height) p.y = -20;

        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      });

      this.animationId = requestAnimationFrame(animate);
    };

    animate();
  }

  private stopConfetti() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
}
