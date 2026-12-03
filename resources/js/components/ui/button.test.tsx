import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vite-plus/test';
import { PendingButton } from './button';

describe('PendingButton', () => {
    it('marks a pending submit as busy and prevents activation', () => {
        const markup = renderToStaticMarkup(
            <PendingButton type="submit" pending pendingLabel="Saving…">
                Save expense
            </PendingButton>,
        );

        expect(markup).toMatch(/<button[^>]*type="submit"/);
        expect(markup).toMatch(/<button[^>]*disabled=""[^>]*aria-busy="true"/);
        expect(markup).toMatch(/<svg[^>]*aria-hidden="true"/);
        expect(markup).toContain('Saving…');
    });

    it('respects disabled independently of pending', () => {
        const render = (disabled: boolean) =>
            renderToStaticMarkup(
                <PendingButton disabled={disabled} pending={false} pendingLabel="Saving…">
                    Save expense
                </PendingButton>,
            );

        expect(render(true)).toMatch(/<button[^>]*disabled=""/);
        expect(render(false)).not.toMatch(/<button[^>]*disabled=""/);
        expect(render(false)).not.toContain('aria-busy');
    });

    it('keeps the name of an icon-only action while it is pending', () => {
        const markup = renderToStaticMarkup(
            <PendingButton size="icon" pending pendingLabel="Marking paid…" aria-label="Mark Internet paid">
                <svg aria-hidden="true" />
            </PendingButton>,
        );

        expect(markup).toMatch(/<button[^>]*aria-label="Mark Internet paid"/);
        expect(markup).not.toContain('Marking paid…');
    });
});
