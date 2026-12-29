import { en, type TranslationKey } from '@/lib/translations/en';
import { es } from '@/lib/translations/es';

export type Locale = 'es' | 'en';

export type TranslationValues = Record<string, string | number>;

export type Translate = (key: TranslationKey, values?: TranslationValues) => string;

export const defaultLocale: Locale = 'es';

const translations: Record<Locale, Record<TranslationKey, string>> = { es, en };

export function isLocale(value: unknown): value is Locale {
    return value === 'es' || value === 'en';
}

/** Read a text in one language, and fill in its :names. */
function translate(locale: Locale, key: TranslationKey, values: TranslationValues = {}): string {
    return translations[locale][key].replace(/:([a-z]+)/g, (placeholder, name: string) => String(values[name] ?? placeholder));
}

export const translators: Record<Locale, Translate> = {
    es: (key, values) => translate('es', key, values),
    en: (key, values) => translate('en', key, values),
};
