import { Check, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vite-plus/test';
import { Dialog, DialogTrigger } from './dialog';
import { EditIconButton, IconButton } from './icon-button';
import { TooltipProvider } from './tooltip';

function render(content: ReactNode) {
    return renderToStaticMarkup(<TooltipProvider>{content}</TooltipProvider>);
}

describe('IconButton', () => {
    it('can trigger a tooltip and a confirmation dialog from the same named button', () => {
        const markup = render(
            <Dialog>
                <DialogTrigger asChild>
                    <IconButton icon={Trash2} tooltip="Delete" aria-label="Delete Groceries" />
                </DialogTrigger>
            </Dialog>,
        );

        const buttons = markup.match(/<button[^>]*>/g);
        expect(buttons).toHaveLength(1);
        expect(buttons?.[0]).toContain('aria-label="Delete Groceries"');
        expect(buttons?.[0]).toContain('aria-haspopup="dialog"');
        expect(buttons?.[0]).toContain('type="button"');
    });

    it('preserves the form association and accessible name while pending', () => {
        const markup = render(<IconButton icon={Check} tooltip="Mark paid" aria-label="Mark Internet paid" type="submit" form="internet-payment" pending />);
        const [button] = markup.match(/<button[^>]*>/g) ?? [];

        expect(button).toContain('form="internet-payment"');
        expect(button).toContain('type="submit"');
        expect(button).toContain('aria-label="Mark Internet paid"');
        expect(button).toContain('aria-busy="true"');
        expect(button).toContain('disabled=""');
    });

    it('keeps the reason for an unavailable action keyboard reachable', () => {
        const markup = render(<IconButton icon={Check} tooltip="Ended" disabled />);

        expect(markup).toMatch(/<span[^>]*role="group"[^>]*aria-label="Ended"[^>]*tabindex="0"/);
        expect(markup).toMatch(/<button[^>]*disabled=""[^>]*aria-label="Ended"/);
    });

    it('uses the same secondary surface for standard and compact Edit', () => {
        const standard = render(<EditIconButton aria-label="Edit Groceries" />);
        const compact = render(<EditIconButton aria-label="Edit Groceries" size="icon-sm" />);

        expect(standard).toContain('bg-secondary ');
        expect(standard).toContain('size-9 ');
        expect(compact).toContain('bg-secondary ');
        expect(compact).toContain('size-7 ');
    });
});
