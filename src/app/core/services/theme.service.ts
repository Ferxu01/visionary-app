import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, effect, inject, Injectable, signal } from '@angular/core';
import {
  defaultScheme,
  isThemeScheme,
  type ResolvedTheme,
  type ThemeScheme,
} from '@core/components/theme/theme.model';

export const THEME_STORAGE_KEY = 'theme';
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

/**
 * Estado global del tema. Persiste la preferencia en `localStorage` y aplica el tema
 * resuelto en `<html data-theme="light|dark">`, que es lo que consumen los estilos.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _document = inject(DOCUMENT);
  private readonly _darkQuery = this._document.defaultView?.matchMedia?.(DARK_SCHEME_QUERY);

  private readonly _systemPrefersDark = signal(this._darkQuery?.matches ?? false);
  private readonly _scheme = signal<ThemeScheme>(this.readStoredScheme());

  readonly scheme = this._scheme.asReadonly();

  readonly resolvedTheme = computed<ResolvedTheme>(() => {
    const scheme = this._scheme();
    if (scheme !== 'auto') return scheme;
    return this._systemPrefersDark() ? 'dark' : 'light';
  });

  constructor() {
    const onSystemChange = (event: MediaQueryListEvent) =>
      this._systemPrefersDark.set(event.matches);
    this._darkQuery?.addEventListener('change', onSystemChange);
    inject(DestroyRef).onDestroy(() =>
      this._darkQuery?.removeEventListener('change', onSystemChange),
    );

    effect(() => {
      const theme = this.resolvedTheme();
      const root = this._document.documentElement;
      root.setAttribute('data-theme', theme);
      root.style.colorScheme = theme;
    });

    effect(() => this.writeStoredScheme(this._scheme()));
  }

  setScheme(scheme: ThemeScheme): void {
    this._scheme.set(scheme);
  }

  private readStoredScheme(): ThemeScheme {
    try {
      const stored = this._document.defaultView?.localStorage.getItem(THEME_STORAGE_KEY);
      return isThemeScheme(stored) ? stored : defaultScheme;
    } catch {
      return defaultScheme;
    }
  }

  private writeStoredScheme(scheme: ThemeScheme): void {
    try {
      this._document.defaultView?.localStorage.setItem(THEME_STORAGE_KEY, scheme);
    } catch {
      // Almacenamiento no disponible (modo privado, cookies bloqueadas…): se ignora.
    }
  }
}
