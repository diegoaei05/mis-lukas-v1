import { Link } from '@inertiajs/react';
import type { ComponentProps } from 'react';

type YearSwitcherProps = {
    year: number;
    years: readonly number[];
    hrefForYear: (year: number) => ComponentProps<typeof Link>['href'];
};

export function YearSwitcher({ year, years, hrefForYear }: YearSwitcherProps) {
    return (
        <nav aria-label="Report year" className="inline-flex max-w-full flex-wrap gap-1 self-start rounded-(--radius-control) bg-muted p-1 sm:max-w-1/2 sm:justify-end">
            {years.map((option) => (
                <Link
                    key={option}
                    href={hrefForYear(option)}
                    preserveScroll
                    aria-current={option === year ? 'page' : undefined}
                    className="inline-flex h-8 items-center justify-center rounded-(--radius-segment) px-3 text-sm font-medium text-muted-foreground tabular-nums transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-button-ring aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-xs"
                >
                    {option}
                </Link>
            ))}
        </nav>
    );
}
