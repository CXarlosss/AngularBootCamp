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
    description: 'Arcade 8 bits · borde dorado, VT323 y botones con hundimiento',
    available: true,
  },
  {
    id: 'clasico',
    label: 'Clásico',
    description: 'Club deportivo elegante · crema, azul marino y Playfair Display',
    available: true,
  },
  {
    id: 'dragon',
    label: 'Dragón',
    description: 'Fantasía épica · escamas, borde doble dorado, Cinzel y brasas',
    available: true,
  },
] as const;

const UI_THEME_STORAGE_KEY = 'fc_ui_theme';
const COLOR_PREF_STORAGE_KEY = 'theme_preference';
const DRAGON_EMBERS_STORAGE_KEY = 'fc_dragon_embers';

const THEME_META_COLORS: Record<Exclude<UiThemeId, 'actual'>, string> = {
  retro: '#2B1B3D',
  clasico: '#F7F1E3',
  dragon: '#2A0808',
};

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly sb = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  private readonly currentPreference = signal<ThemePreference>(this.readInitialPreference());
  private readonly currentUiTheme = signal<UiThemeId>(this.readInitialUiTheme());
  private readonly currentDragonEmbers = signal<boolean>(this.readInitialDragonEmbers());
  private hasAppliedInitial = false;

  readonly preference = this.currentPreference.asReadonly();
  readonly uiTheme = this.currentUiTheme.asReadonly();
  readonly dragonEmbers = this.currentDragonEmbers.asReadonly();
  readonly availableThemes = UI_THEMES;
  readonly supportsColorScheme = computed(() => this.currentUiTheme() === 'actual');

  constructor() {
    effect(() => {
      const ui = this.currentUiTheme();
      const pref = this.currentPreference();
      const embers = this.currentDragonEmbers();
      const allowTransition = this.hasAppliedInitial;
      this.hasAppliedInitial = true;
      this.applyTheme(ui, pref, embers, allowTransition);
    });

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener?.('change', () => {
        if (this.currentUiTheme() === 'actual' && this.currentPreference() === 'system') {
          this.applyTheme('actual', 'system', this.currentDragonEmbers(), false);
        }
      });
    }
  }

  async loadPreference(): Promise<void> {
    this.currentUiTheme.set(this.readInitialUiTheme());
    this.currentPreference.set(this.readInitialPreference());
    this.currentDragonEmbers.set(this.readInitialDragonEmbers());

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

  setDragonEmbers(enabled: boolean): void {
    this.currentDragonEmbers.set(enabled);
    this.safeSetStorage(DRAGON_EMBERS_STORAGE_KEY, enabled ? '1' : '0');
  }

  toggleDragonEmbers(): void {
    this.setDragonEmbers(!this.currentDragonEmbers());
  }

  private applyTheme(
    ui: UiThemeId,
    pref: ThemePreference,
    embers: boolean,
    allowTransition: boolean
  ): void {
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

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const updateDOM = () => {
      const root = document.documentElement;
      const body = document.body;
      root.setAttribute('data-ui-theme', ui);
      root.setAttribute(
        'data-dragon-embers',
        ui === 'dragon' && embers && !reducedMotion ? 'on' : 'off'
      );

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
          ui === 'actual'
            ? activeMode === 'light'
              ? '#f8fafc'
              : '#09090B'
            : THEME_META_COLORS[ui];
        meta.setAttribute('content', color);
      }
    };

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
      const raw =
        typeof localStorage !== 'undefined' ? localStorage.getItem(UI_THEME_STORAGE_KEY) : null;
      const match = UI_THEMES.find((t) => t.id === raw && t.available);
      return match ? match.id : 'actual';
    } catch {
      return 'actual';
    }
  }

  private readInitialPreference(): ThemePreference {
    try {
      const raw =
        typeof localStorage !== 'undefined' ? localStorage.getItem(COLOR_PREF_STORAGE_KEY) : null;
      return this.isValidColorPref(raw) ? raw : 'system';
    } catch {
      return 'system';
    }
  }

  private readInitialDragonEmbers(): boolean {
    try {
      const raw =
        typeof localStorage !== 'undefined' ? localStorage.getItem(DRAGON_EMBERS_STORAGE_KEY) : null;
      return raw !== '0';
    } catch {
      return true;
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
