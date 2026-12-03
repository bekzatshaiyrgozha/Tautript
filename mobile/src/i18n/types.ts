export type Lang = 'kk' | 'ru' | 'en';

/** A text in all three app languages. */
export type Localized = Record<Lang, string>;

export const LANGUAGES: { code: Lang; label: string; name: string }[] = [
  { code: 'kk', label: 'Қаз', name: 'Қазақша' },
  { code: 'ru', label: 'Рус', name: 'Русский' },
  { code: 'en', label: 'Eng', name: 'English' },
];
