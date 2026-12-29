import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ThemeService } from './theme.service';
import { SupabaseService } from '../supabase.service';
import { AuthService } from '../auth/auth.service';

describe('ThemeService (data-ui-theme + Retro + startViewTransition guard)', () => {
  let mockSb: any;

  const setVisibilityState = (state: 'visible' | 'hidden') => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => state,
    });
  };

  const mockMatchMedia = ({ dark = true, reduced = false } = {}) => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches:
          (query.includes('prefers-color-scheme: dark') && dark) ||
          (query.includes('prefers-reduced-motion: reduce') && reduced),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  };

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-ui-theme');
    document.documentElement.removeAttribute('data-theme');
    document.body.removeAttribute('data-theme');
    delete (document as any).startViewTransition;
    setVisibilityState('visible');
    mockMatchMedia({ dark: true, reduced: false });

    mockSb = {
      from: vi.fn(() => mockSb),
      select: vi.fn(() => mockSb),
      update: vi.fn(() => mockSb),
      eq: vi.fn(() => Promise.resolve({ data: null, error: null })),
      single: vi.fn(() => Promise.resolve({ data: null, error: null })),
    };
    mockSb.client = mockSb;

    TestBed.configureTestingModule({
      providers: [
        ThemeService,
        { provide: SupabaseService, useValue: mockSb },
        { provide: AuthService, useValue: { user: signal(null) } },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (document as any).startViewTransition;
  });

  it('sets data-ui-theme="actual" by default and preserves Claro / Oscuro', () => {
    const svc = TestBed.inject(ThemeService);
    TestBed.flushEffects();

    expect(svc.uiTheme()).toBe('actual');
    expect(document.documentElement.getAttribute('data-ui-theme')).toBe('actual');

    svc.setPreference('light');
    TestBed.flushEffects();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.body.getAttribute('data-theme')).toBe('light');

    svc.setPreference('dark');
    TestBed.flushEffects();
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
    expect(document.body.getAttribute('data-theme')).toBeNull();
  });

  it('switches to data-ui-theme="retro", persists offline in localStorage, and clears data-theme="light"', () => {
    const svc = TestBed.inject(ThemeService);
    svc.setPreference('light');
    TestBed.flushEffects();
    expect(document.body.getAttribute('data-theme')).toBe('light');

    svc.setUiTheme('retro');
    TestBed.flushEffects();

    expect(svc.uiTheme()).toBe('retro');
    expect(localStorage.getItem('fc_ui_theme')).toBe('retro');
    expect(document.documentElement.getAttribute('data-ui-theme')).toBe('retro');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
    expect(document.body.getAttribute('data-theme')).toBeNull();

    // Ignora temas aún no disponibles (clasico / dragon)
    svc.setUiTheme('dragon');
    expect(svc.uiTheme()).toBe('retro');

    // Al volver a "actual", recupera automáticamente el modo claro guardado
    svc.setUiTheme('actual');
    TestBed.flushEffects();
    expect(document.documentElement.getAttribute('data-ui-theme')).toBe('actual');
    expect(document.body.getAttribute('data-theme')).toBe('light');
  });

  it('hydrates persisted retro theme synchronously on startup without flicker', () => {
    localStorage.setItem('fc_ui_theme', 'retro');
    const svc = TestBed.inject(ThemeService);
    TestBed.flushEffects();

    expect(svc.uiTheme()).toBe('retro');
    expect(document.documentElement.getAttribute('data-ui-theme')).toBe('retro');
  });

  it('NEVER calls startViewTransition when document is hidden or prefers-reduced-motion is active, and handles aborted transitions safely', async () => {
    const startTransitionSpy = vi.fn((cb: () => void) => {
      cb();
      return {
        ready: Promise.reject(new DOMException('Transition aborted', 'InvalidStateError')),
        finished: Promise.reject(new DOMException('Transition aborted', 'InvalidStateError')),
      };
    });
    (document as any).startViewTransition = startTransitionSpy;

    // 1. Documento oculto -> NO debe llamar a startViewTransition (evita InvalidStateError Document hidden)
    setVisibilityState('hidden');
    const svc = TestBed.inject(ThemeService);
    TestBed.flushEffects();
    svc.setUiTheme('retro');
    TestBed.flushEffects();
    expect(startTransitionSpy).not.toHaveBeenCalled();
    expect(document.documentElement.getAttribute('data-ui-theme')).toBe('retro');

    // 2. prefers-reduced-motion: reduce -> tampoco llama a startViewTransition
    setVisibilityState('visible');
    mockMatchMedia({ dark: true, reduced: true });
    svc.setUiTheme('actual');
    TestBed.flushEffects();
    expect(startTransitionSpy).not.toHaveBeenCalled();

    // 3. Documento visible + movimiento normal -> llama y absorbe rechazos sin error no capturado
    mockMatchMedia({ dark: true, reduced: false });
    svc.setUiTheme('retro');
    TestBed.flushEffects();
    await Promise.resolve();
    expect(startTransitionSpy).toHaveBeenCalledTimes(1);
    expect(document.documentElement.getAttribute('data-ui-theme')).toBe('retro');
  });
});

