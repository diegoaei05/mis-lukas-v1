import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { fieldErrorProps } from '@/lib/field-error';
import { update } from '@/routes/password';
import { useTranslation } from '@/hooks/use-translation';
import type { AuthPageLayout } from '@/types';

type Props = {
    token: string;
    email: string;
    passwordRules: string;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
    const { t } = useTranslation();
    return (
        <>
            <Head title={t('auth.reset.title')} />

            <Form {...update.form()} transform={(data) => ({ ...data, token, email })} resetOnSuccess={['password', 'password_confirmation']}>
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <div className="grid gap-2">
                            <Label htmlFor="email">{t('auth.reset.email')}</Label>
                            <Input id="email" type="email" name="email" autoComplete="email" value={email} className="mt-1 block w-full" readOnly {...fieldErrorProps('email-error', errors.email)} />
                            <InputError id="email-error" message={errors.email} className="mt-2" />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password">{t('auth.password')}</Label>
                            <PasswordInput id="password" name="password" autoComplete="new-password" className="mt-1 block w-full" autoFocus placeholder={t('auth.password')} passwordrules={passwordRules} {...fieldErrorProps('password-error', errors.password)} />
                            <InputError id="password-error" message={errors.password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">{t('auth.confirm.title')}</Label>
                            <PasswordInput id="password_confirmation" name="password_confirmation" autoComplete="new-password" className="mt-1 block w-full" placeholder={t('auth.confirm.title')} passwordrules={passwordRules} {...fieldErrorProps('password_confirmation-error', errors.password_confirmation)} />
                            <InputError id="password_confirmation-error" message={errors.password_confirmation} className="mt-2" />
                        </div>

                        <Button type="submit" className="mt-4 w-full" disabled={processing} data-test="reset-password-button">
                            {processing && <Spinner />}
                            {t('auth.reset.title')}
                        </Button>
                    </div>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: 'auth.reset.title',
    description: 'auth.reset.description',
} satisfies AuthPageLayout;
