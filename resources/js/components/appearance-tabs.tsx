import type { LucideIcon } from 'lucide-react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { ComponentProps } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Appearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/use-translation';

type AppearanceTabsProps = Omit<Extract<ComponentProps<typeof ToggleGroup>, { type: 'single' }>, 'type' | 'value' | 'defaultValue' | 'onValueChange'>;

export default function AppearanceToggleTab({ className = '', ...props }: AppearanceTabsProps) {
    const { t } = useTranslation();
    const { appearance, updateAppearance } = useAppearance();

    const tabs: { value: Appearance; icon: LucideIcon; label: string }[] = [
        { value: 'light', icon: Sun, label: t('settings.appearance.light') },
        { value: 'dark', icon: Moon, label: t('settings.appearance.dark') },
        { value: 'system', icon: Monitor, label: t('settings.appearance.system') },
    ];

    return (
        <ToggleGroup
            {...props}
            type="single"
            value={appearance}
            onValueChange={(value) => {
                if (value === 'light' || value === 'dark' || value === 'system') {
                    updateAppearance(value);
                }
            }}
            aria-label={t('settings.appearance.title')}
            className={cn('inline-flex flex-wrap gap-1 rounded-(--radius-control) bg-muted p-1', className)}
        >
            {tabs.map(({ value, icon: Icon, label }) => (
                <ToggleGroupItem
                    key={value}
                    value={value}
                    className="gap-1.5 rounded-(--radius-segment) px-3 text-muted-foreground first:rounded-(--radius-segment) last:rounded-(--radius-segment) focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-button-ring focus-visible:outline-solid data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-xs"
                >
                    <Icon aria-hidden="true" />
                    {label}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    );
}
