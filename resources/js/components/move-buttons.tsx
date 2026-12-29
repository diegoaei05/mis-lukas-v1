import { Form } from '@inertiajs/react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { ComponentProps } from 'react';
import { IconButton } from '@/components/ui/icon-button';

type MoveButtonsProps = {
    form: Pick<ComponentProps<typeof Form>, 'action' | 'method'>;
    name: string;
    isFirst: boolean;
    isLast: boolean;
    size?: 'icon' | 'icon-sm';
    testId: string;
};

export function MoveButtons({ form, name, isFirst, isLast, size = 'icon-sm', testId }: MoveButtonsProps) {
    return (
        <Form {...form} options={{ preserveScroll: true }} disableWhileProcessing className="flex gap-1.5">
            {({ processing }) => (
                <>
                    <IconButton icon={ArrowUp} tooltip="Move up" type="submit" name="direction" value="up" size={size} disabled={isFirst || processing} aria-label={`Move ${name} up`} data-test={`move-up-${testId}`} />
                    <IconButton icon={ArrowDown} tooltip="Move down" type="submit" name="direction" value="down" size={size} disabled={isLast || processing} aria-label={`Move ${name} down`} data-test={`move-down-${testId}`} />
                </>
            )}
        </Form>
    );
}
