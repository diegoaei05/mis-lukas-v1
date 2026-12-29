import { Form } from '@inertiajs/react';
import { useRef } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button, PendingButton } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { fieldErrorProps } from '@/lib/field-error';
import { useTranslation } from '@/hooks/use-translation';

export default function DeleteUser() {
    const { t } = useTranslation();
    const passwordInput = useRef<HTMLInputElement>(null);

    return (
        <div className="space-y-6">
            <Heading variant="small" title={t('settings.delete.title')} description={t('settings.delete.description')} />
            <div className="space-y-4 rounded-(--radius-surface) border border-border bg-card p-4">
                <div className="relative space-y-0.5 text-destructive-soft-foreground">
                    <p className="font-medium">{t('common.warning')}</p>
                    <p className="text-sm">{t('settings.delete.warning')}</p>
                </div>

                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="destructive-soft" data-test="delete-user-button">
                            {t('settings.delete.title')}
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogTitle>{t('settings.delete.question')}</DialogTitle>
                        <DialogDescription>{t('settings.delete.confirm')}</DialogDescription>

                        <Form
                            {...ProfileController.destroy.form()}
                            options={{
                                preserveScroll: true,
                            }}
                            onError={() => passwordInput.current?.focus()}
                            resetOnSuccess
                            className="space-y-6"
                        >
                            {({ resetAndClearErrors, processing, errors }) => (
                                <>
                                    <div className="grid gap-2">
                                        <Label htmlFor="password" className="sr-only">
                                            {t('auth.password')}
                                        </Label>

                                        <PasswordInput id="password" name="password" ref={passwordInput} placeholder={t('auth.password')} autoComplete="current-password" {...fieldErrorProps('password-error', errors.password)} />

                                        <InputError id="password-error" message={errors.password} />
                                    </div>

                                    <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        <DialogClose asChild>
                                            <Button type="button" variant="secondary" onClick={() => resetAndClearErrors()}>
                                                {t('common.cancel')}
                                            </Button>
                                        </DialogClose>

                                        <PendingButton type="submit" variant="destructive" pending={processing} pendingLabel={t('common.deleting')} data-test="confirm-delete-user-button">
                                            {t('settings.delete.title')}
                                        </PendingButton>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}
