import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PaidStatusIcon({ amountDiffers = false }: { amountDiffers?: boolean }) {
    return (
        <span
            className={cn(
                'inline-flex size-5 shrink-0 items-center justify-center rounded-full',
                amountDiffers ? 'bg-warning-status text-warning-status-foreground' : 'bg-success-status text-success-status-foreground',
            )}
            role="img"
            aria-label={amountDiffers ? 'Paid amount differs from expected' : 'Paid'}
        >
            {amountDiffers ? (
                <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v8m0 5h.01" />
                </svg>
            ) : (
                <Check className="size-3" aria-hidden="true" />
            )}
        </span>
    );
}
