import { Link } from '@inertiajs/react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export type SegmentedLink = {
    key: string | number;
    label: string | number;
    href: ComponentProps<typeof Link>['href'];
    current: boolean;
};

export function SegmentedLinks({ label, links, className }: { label: string; links: SegmentedLink[]; className?: string }) {
    return (
        <nav aria-label={label} className={cn('inline-flex max-w-full flex-wrap gap-1 self-start rounded-(--radius-control) bg-muted p-1', className)}>
            {links.map((link) => (
                <Link
                    key={link.key}
                    href={link.href}
                    preserveScroll
                    aria-current={link.current ? 'page' : undefined}
                    className="inline-flex h-8 items-center justify-center rounded-(--radius-segment) px-3 text-sm font-medium text-muted-foreground tabular-nums transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-button-ring aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-xs"
                >
                    {link.label}
                </Link>
            ))}
        </nav>
    );
}
