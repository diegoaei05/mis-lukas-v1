import { Form } from '@inertiajs/react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { ComponentProps } from 'react';
import { IconButton } from '@/components/ui/icon-button';
import { useTranslation } from '@/hooks/use-translation';

type MoveButtonsProps = {
    form: Pick<ComponentProps<typeof Form>, 'action' | 'method'>;
    name: string;
    isFirst: boolean;
    isLast: boolean;
    size?: 'icon' | 'icon-sm';
    testId: string;
};

export function MoveButtons({ form, name, isFirst, isLast, size = 'icon-sm', testId }: MoveButtonsProps) {
    const { t } = useTranslation();
    return (
        <Form {...form} options={{ preserveScroll: true }} disableWhileProcessing className="flex gap-1.5">
            {({ processing }) => (
                <>
                    <IconButton icon={ArrowUp} tooltip={t('common.moveUp')} type="submit" name="direction" value="up" size={size} disabled={isFirst || processing} aria-label={t('common.moveUpNamed', { name })} data-test={`move-up-${testId}`} />
                    <IconButton icon={ArrowDown} tooltip={t('common.moveDown')} type="submit" name="direction" value="down" size={size} disabled={isLast || processing} aria-label={t('common.moveDownNamed', { name })} data-test={`move-down-${testId}`} />
                </>
            )}
        </Form>
    );
}
