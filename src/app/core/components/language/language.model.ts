export const availableLangs = ['es', 'en'] as const;
export const defaultLang: LangCode = 'es';

export const AVAILABLE_LANGUAGES = [
  { id: 'es', label: 'SPANISH' },
  { id: 'en', label: 'ENGLISH' },
] as const;

export type LangCode = (typeof AVAILABLE_LANGUAGES)[number]['id'];
export type Language = (typeof AVAILABLE_LANGUAGES)[number];
