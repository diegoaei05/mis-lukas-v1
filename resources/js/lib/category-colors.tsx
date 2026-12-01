import { cn } from '@/lib/utils';

const categoryFills: Record<string, string> = {
    green: 'bg-category-green',
    purple: 'bg-category-purple',
    blue: 'bg-category-blue',
    gold: 'bg-category-gold',
    red: 'bg-category-red',
    orange: 'bg-category-orange',
    teal: 'bg-category-teal',
    pink: 'bg-category-pink',
    indigo: 'bg-category-indigo',
    coral: 'bg-category-coral',
    cyan: 'bg-category-cyan',
    magenta: 'bg-category-magenta',
};

export function categoryFillClass(color: string | null): string {
    if (color === null || color === '') {
        return '';
    }

    return categoryFills[color] ?? '';
}

export function CategoryPill({ label, color }: { label: string | null; color: string | null }) {
    if (label === null || label === '') {
        return <span className="font-medium text-white">-</span>;
    }

    const fill = categoryFillClass(color);

    if (fill === '') {
        return <span className="break-words">{label}</span>;
    }

    return (
        <span className="inline-flex max-w-full items-center gap-2">
            <span className={cn('size-3 shrink-0 rounded-full', fill)} aria-hidden />
            <span className="min-w-0 break-words">{label}</span>
        </span>
    );
}
