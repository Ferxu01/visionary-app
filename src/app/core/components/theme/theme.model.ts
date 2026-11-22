export const THEME_SCHEMES = ['auto', 'light', 'dark'] as const;
export const defaultScheme: ThemeScheme = 'auto';

/** Preferencia elegida por el usuario (`auto` sigue al sistema operativo). */
export type ThemeScheme = (typeof THEME_SCHEMES)[number];

/** Tema realmente aplicado al documento. */
export type ResolvedTheme = Exclude<ThemeScheme, 'auto'>;

export interface ThemeSchemeOption {
  readonly id: ThemeScheme;
  readonly label: string;
  readonly icon: string;
}

export const THEME_SCHEME_OPTIONS: readonly ThemeSchemeOption[] = [
  { id: 'auto', label: 'AUTO', icon: 'bolt' },
  { id: 'light', label: 'LIGHT', icon: 'sun' },
  { id: 'dark', label: 'DARK', icon: 'moon' },
];

export function isThemeScheme(value: unknown): value is ThemeScheme {
  return THEME_SCHEMES.some((scheme) => scheme === value);
}
