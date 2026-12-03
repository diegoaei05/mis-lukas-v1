import type { ReactNode } from 'react';
import { Toggle } from '@/components/ui/toggle';

export function MonthChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <Toggle
            type="button"
            pressed={active}
            onPressedChange={onClick}
            className="h-auto min-w-0 rounded-full border border-button-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:ring-0 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-button-ring data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
        >
            {children}
        </Toggle>
    );
}
