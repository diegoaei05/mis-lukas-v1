import { KeyRound, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, PendingButton } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { Passkey } from '@/types/auth';
import { useTranslation } from '@/hooks/use-translation';

type Props = {
    passkey: Passkey;
    onDelete: (id: number, onError: () => void) => void;
};

export default function PasskeyItem({ passkey, onDelete }: Props) {
    const { t } = useTranslation();
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDelete = () => {
        setIsDeleting(true);
        onDelete(passkey.id, () => setIsDeleting(false));
    };

    return (
        <div className="flex items-center justify-between border-b p-4 last:border-b-0">
            <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-(--radius-control) bg-muted">
                    <KeyRound className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                        <p className="font-medium tracking-tight">{passkey.name}</p>
                        {passkey.authenticator && <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase ring-1 ring-border ring-inset">{passkey.authenticator}</span>}
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {t('passkeys.added', { time: passkey.created_at_diff })}
                        {passkey.last_used_at_diff && (
                            <>
                                <span className="mx-1 text-muted-foreground/50">/</span>
                                {t('passkeys.lastUsed', { time: passkey.last_used_at_diff })}
                            </>
                        )}
                    </p>
                </div>
            </div>

            <Dialog>
                <DialogTrigger asChild>
                    <Button type="button" variant="destructive-soft" size="icon" aria-label={t('passkeys.removeNamed', { name: passkey.name })}>
                        <Trash2 aria-hidden="true" />
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogTitle>{t('passkeys.remove')}</DialogTitle>
                    <DialogDescription>{t('passkeys.removeQuestion', { name: passkey.name })}</DialogDescription>
                    <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <DialogClose asChild>
                            <Button variant="secondary">{t('common.cancel')}</Button>
                        </DialogClose>
                        <PendingButton type="button" variant="destructive" onClick={handleDelete} pending={isDeleting} pendingLabel={t('passkeys.removing')}>
                            {t('passkeys.remove')}
                        </PendingButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
