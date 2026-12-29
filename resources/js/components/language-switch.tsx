import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { updateLocale, useTranslation } from '@/hooks/use-translation';
import { isLocale, type Locale } from '@/lib/translate';
import { cn } from '@/lib/utils';

const languages: { value: Locale; short: string; name: string }[] = [
    { value: 'es', short: 'ES', name: 'Español' },
    { value: 'en', short: 'EN', name: 'English' },
];

export function LanguageSwitch({ className }: { className?: string }) {
    const { locale, t } = useTranslation();

    return (
        <ToggleGroup
            type="single"
            value={locale}
            onValueChange={(value) => {
                if (isLocale(value)) {
                    updateLocale(value);
                }
            }}
            aria-label={t('common.language')}
            className={cn('inline-flex gap-1 rounded-(--radius-control) bg-muted p-1', className)}
        >
            {languages.map(({ value, short, name }) => (
                <ToggleGroupItem
                    key={value}
                    value={value}
                    lang={value}
                    aria-label={name}
                    title={name}
                    data-test={`language-${value}`}
                    className="h-8 rounded-(--radius-segment) px-3 text-muted-foreground first:rounded-(--radius-segment) last:rounded-(--radius-segment) focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-button-ring focus-visible:outline-solid data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-xs"
                >
                    {short}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    );
}
