import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { SupabaseService } from '../supabase.service';
import { AuthService } from '../auth/auth.service';

export type ThemePreference = 'system' | 'light' | 'dark';
export type UiThemeId = 'actual' | 'retro' | 'clasico' | 'dragon';

export interface UiThemeMeta {
  readonly id: UiThemeId;
  readonly label: string;
  readonly description: string;
  readonly available: boolean;
}

export const UI_THEMES: readonly UiThemeMeta[] = [
  {
    id: 'actual',
    label: 'Actual',
    description: 'Limpio y deportivo · conserva Claro, Sistema y Oscuro',
    available: true,
  },
  {
    id: 'retro',
    label: 'Retro',
    description: 'Esquinas rectas, sombras duras y fuente pixel',
    available: true,
  },
  {
    id: 'clasico',
    label: 'Clásico',
    description: 'Próximamente',
    available: false,
  },
  {
    id: 'dragon',
    label: 'Dragón',
    description: 'Próximamente',
    available: false,
  },
] as const;

const UI_THEME_STORAGE_KEY = 'fc_ui_theme';
const COLOR_PREF_STORAGE_KEY = 'theme_preference';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly sb = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  private readonly currentPreference = signal<ThemePreference>(this.readInitialPreference());
  private readonly currentUiTheme = signal<UiThemeId>(this.readInitialUiTheme());
  private hasAppliedInitial = false;

  readonly preference = this.currentPreference.asReadonly();
  readonly uiTheme = this.currentUiTheme.asReadonly();
  readonly availableThemes = UI_THEMES;
  readonly supportsColorScheme = computed(() => this.currentUiTheme() === 'actual');

  constructor() {
    effect(() => {
      const ui = this.currentUiTheme();
      const pref = this.currentPreference();
      const allowTransition = this.hasAppliedInitial;
      this.hasAppliedInitial = true;
      this.applyTheme(ui, pref, allowTransition);
    });

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener?.('change', () => {
        if (this.currentUiTheme() === 'actual' && this.currentPreference() === 'system') {
          this.applyTheme('actual', 'system', false);
        }
      });
    }
  }

  async loadPreference(): Promise<void> {
    const localUi = this.readInitialUiTheme();
    this.currentUiTheme.set(localUi);

    const localPref = this.readInitialPreference();
    this.currentPreference.set(localPref);

    const user = this.auth.user();
    if (!user) return;

    try {
      const { data } = await this.sb
        .from('profiles')
        .select('theme_preference')
        .eq('id', user.id)
        .single();

      if (data?.theme_preference && this.isValidColorPref(data.theme_preference)) {
        this.currentPreference.set(data.theme_preference);
        this.safeSetStorage(COLOR_PREF_STORAGE_KEY, data.theme_preference);
      }
    } catch (e) {
      console.warn('Could not load theme preference from DB', e);
    }
  }

  async setPreference(pref: ThemePreference): Promise<void> {
    if (!this.isValidColorPref(pref)) return;
    this.currentPreference.set(pref);
    this.safeSetStorage(COLOR_PREF_STORAGE_KEY, pref);

    const user = this.auth.user();
    if (!user) return;

    try {
      await this.sb
        .from('profiles')
        .update({ theme_preference: pref })
        .eq('id', user.id);
    } catch (e) {
      console.error('Error saving theme preference to DB', e);
    }
  }

  setUiTheme(theme: UiThemeId): void {
    const meta = UI_THEMES.find((t) => t.id === theme);
    if (!meta || !meta.available) return;

    this.currentUiTheme.set(theme);
    this.safeSetStorage(UI_THEME_STORAGE_KEY, theme);
  }

  private applyTheme(ui: UiThemeId, pref: ThemePreference, allowTransition: boolean): void {
    if (typeof document === 'undefined') return;

    let activeMode: 'light' | 'dark' = 'dark';
    if (ui === 'actual') {
      if (pref === 'system') {
        const prefersDark =
          typeof window !== 'undefined' && typeof window.matchMedia === 'function'
            ? window.matchMedia('(prefers-color-scheme: dark)').matches
            : true;
        activeMode = prefersDark ? 'dark' : 'light';
      } else {
        activeMode = pref;
      }
    }

    const updateDOM = () => {
      const root = document.documentElement;
      const body = document.body;
      root.setAttribute('data-ui-theme', ui);

      if (ui === 'actual' && activeMode === 'light') {
        root.setAttribute('data-theme', 'light');
        body?.setAttribute('data-theme', 'light');
      } else {
        root.removeAttribute('data-theme');
        body?.removeAttribute('data-theme');
      }

      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        const color =
          ui === 'retro' ? '#0B0F1A' : activeMode === 'light' ? '#f8fafc' : '#09090B';
        meta.setAttribute('content', color);
      }
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canStartViewTransition =
      allowTransition &&
      !reducedMotion &&
      document.visibilityState === 'visible' &&
      typeof (document as any).startViewTransition === 'function';

    if (canStartViewTransition) {
      try {
        const transition = (document as any).startViewTransition(() => {
          updateDOM();
        });
        transition?.ready?.catch(() => {});
        transition?.finished?.catch(() => {});
        return;
      } catch {
        // Fallback silencioso si el navegador aborta la transición
      }
    }

    updateDOM();
  }

  private readInitialUiTheme(): UiThemeId {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(UI_THEME_STORAGE_KEY) : null;
      const match = UI_THEMES.find((t) => t.id === raw && t.available);
      return match ? match.id : 'actual';
    } catch {
      return 'actual';
    }
  }

  private readInitialPreference(): ThemePreference {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(COLOR_PREF_STORAGE_KEY) : null;
      return this.isValidColorPref(raw) ? raw : 'system';
    } catch {
      return 'system';
    }
  }

  private isValidColorPref(value: unknown): value is ThemePreference {
    return value === 'system' || value === 'light' || value === 'dark';
  }

  private safeSetStorage(key: string, value: string): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch {
      // Ignorar si almacenamiento no está disponible
    }
  }
}
