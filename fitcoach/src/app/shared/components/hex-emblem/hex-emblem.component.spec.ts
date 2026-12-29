import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { HexEmblemComponent } from './hex-emblem.component';
import { PROGRESSION_RANKS } from '../../../core/progression/progression.catalog';

describe('HexEmblemComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HexEmblemComponent],
    }).compileComponents();
  });

  it('renders hexagonal SVG with rank symbol and division pill', () => {
    const fixture = TestBed.createComponent(HexEmblemComponent);
    fixture.componentRef.setInput('rank', PROGRESSION_RANKS[1]); // Soldado
    fixture.componentRef.setInput('divisionLabel', 'II');
    fixture.componentRef.setInput('shine', true);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(4);
    expect(el.querySelector('.hex-symbol')?.textContent?.trim()).toBe('★★');
    expect(el.querySelector('.hex-division-pill')?.textContent?.trim()).toBe('II');
    expect(el.querySelector('.hex-sheen-bar')).not.toBeNull();
  });

  it('omits division pill for Leyenda and marks is-legend styling', () => {
    const fixture = TestBed.createComponent(HexEmblemComponent);
    fixture.componentRef.setInput('rankId', 'leyenda');
    fixture.componentRef.setInput('divisionLabel', null);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.hex-emblem')?.classList.contains('is-legend')).toBe(true);
    expect(el.querySelector('.hex-symbol')?.textContent?.trim()).toBe('♛');
    expect(el.querySelector('.hex-division-pill')).toBeNull();
  });

  it('disables shine and floating classes when locked', () => {
    const fixture = TestBed.createComponent(HexEmblemComponent);
    fixture.componentRef.setInput('rankId', 'comandante');
    fixture.componentRef.setInput('locked', true);
    fixture.componentRef.setInput('floating', true);
    fixture.componentRef.setInput('shine', true);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const emblem = el.querySelector('.hex-emblem')!;
    expect(emblem.classList.contains('is-locked')).toBe(true);
    expect(emblem.classList.contains('is-floating')).toBe(false);
    expect(el.querySelector('.hex-sheen-bar')).toBeNull();
  });
});

