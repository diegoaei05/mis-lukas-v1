import { router } from '@inertiajs/react';
import { useSyncExternalStore } from 'react';
import { setCookie } from '@/hooks/use-appearance';
import { defaultLocale, isLocale, translators, type Locale, type Translate } from '@/lib/translate';

const cookieName = 'locale';
const listeners = new Set<() => void>();
let currentLocale: Locale = defaultLocale;

function subscribe(callback: () => void): () => void {
    listeners.add(callback);

    return () => listeners.delete(callback);
}

function applyLocale(locale: Locale): void {
    currentLocale = locale;
    document.documentElement.lang = locale;
    listeners.forEach((listener) => listener());
}

function storedLocale(): Locale | null {
    const value = document.cookie
        .split('; ')
        .find((cookie) => cookie.startsWith(`${cookieName}=`))
        ?.slice(cookieName.length + 1);

    return isLocale(value) ? value : null;
}

/** Start in the language of the page, and refresh a page that the browser kept in the other language. */
export function initializeLocale(): void {
    if (typeof document === 'undefined') {
        return;
    }

    if (isLocale(document.documentElement.lang)) {
        currentLocale = document.documentElement.lang;
    }

    router.on('navigate', (event) => {
        const pageLocale = event.detail.page.props.locale;
        const locale = storedLocale() ?? pageLocale;

        if (locale !== currentLocale) {
            applyLocale(locale);
        }

        if (locale !== pageLocale) {
            router.reload();
        }
    });
}

/** Remember the language in this browser, and ask the server for its own texts again. */
export function updateLocale(locale: Locale): void {
    setCookie(cookieName, locale);
    applyLocale(locale);
    router.flushAll();
    router.reload();
}

export function useTranslation(): { locale: Locale; t: Translate } {
    const locale = useSyncExternalStore(
        subscribe,
        () => currentLocale,
        () => defaultLocale,
    );

    return { locale, t: translators[locale] };
}
