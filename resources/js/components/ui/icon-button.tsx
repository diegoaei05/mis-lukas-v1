import { Pencil, type LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTranslation } from '@/hooks/use-translation';

type IconButtonProps = Omit<ComponentProps<typeof Button>, 'asChild' | 'children' | 'size'> & {
    icon: LucideIcon;
    tooltip: string;
    size?: 'icon' | 'icon-sm';
    pending?: boolean;
};

function IconButton({ icon: Icon, tooltip, size = 'icon', type = 'button', variant = 'outline', pending = false, disabled, 'aria-label': label = tooltip, ...props }: IconButtonProps) {
    const button = (
        <Button {...props} type={type} variant={variant} size={size} disabled={disabled || pending} aria-busy={pending || undefined} aria-label={label}>
            {pending ? <Spinner aria-hidden="true" className="motion-reduce:animate-none" /> : <Icon aria-hidden="true" />}
        </Button>
    );

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                {disabled ? (
                    <span role="group" aria-label={label} tabIndex={0} className="inline-flex rounded-(--radius-control) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-button-ring">
                        {button}
                    </span>
                ) : (
                    button
                )}
            </TooltipTrigger>
            <TooltipContent>{tooltip}</TooltipContent>
        </Tooltip>
    );
}

type EditIconButtonProps = Omit<IconButtonProps, 'icon' | 'tooltip' | 'variant' | 'aria-label'> & {
    'aria-label': string;
};

function EditIconButton(props: EditIconButtonProps) {
  const { t } = useTranslation();
    return <IconButton {...props} icon={Pencil} tooltip={t('common.edit')} variant="secondary" />;
}

export { EditIconButton, IconButton };
