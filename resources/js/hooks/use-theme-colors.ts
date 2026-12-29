import { useAppearance } from '@/hooks/use-appearance';

/**
 * Reads named colors from app.css for places that cannot use CSS classes, such as charts.
 * Subscribing to the appearance re-reads them when the theme changes.
 */
export function useThemeColors<Name extends string>(names: readonly Name[]): Record<Name, string> {
    useAppearance();

    const styles = typeof document === 'undefined' ? null : getComputedStyle(document.documentElement);

    return Object.fromEntries(names.map((name) => [name, styles?.getPropertyValue(`--${name}`).trim() ?? ''])) as Record<Name, string>;
}
