export const availableLangs = ['es', 'en'] as const;
export const defaultLang: LangCode = 'es';

export const AVAILABLE_LANGUAGES = [
  { id: 'es', label: 'SPANISH' },
  { id: 'en', label: 'ENGLISH' },
] as const;

export type LangCode = (typeof availableLangs)[number];
export type Language = (typeof AVAILABLE_LANGUAGES)[number];

export function isLangCode(value: unknown): value is LangCode {
  return availableLangs.some((lang) => lang === value);
}
