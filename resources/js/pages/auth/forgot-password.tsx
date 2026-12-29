// Components
import { Form, Head } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { fieldErrorProps } from '@/lib/field-error';
import { login } from '@/routes';
import { email } from '@/routes/password';
import { useTranslation } from '@/hooks/use-translation';
import type { AuthPageLayout } from '@/types';

export default function ForgotPassword({ status }: { status?: string }) {
    const { t } = useTranslation();
    return (
        <>
            <Head title={t('auth.forgot.title')} />

            {status && <div className="mb-4 text-center text-sm font-medium text-success">{status}</div>}

            <div className="space-y-6">
                <Form {...email.form()}>
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="email">{t('auth.email')}</Label>
                                <Input id="email" type="email" name="email" autoComplete="off" autoFocus placeholder={t('auth.emailPlaceholder')} {...fieldErrorProps('email-error', errors.email)} />

                                <InputError id="email-error" message={errors.email} />
                            </div>

                            <div className="my-6 flex items-center justify-start">
                                <Button className="w-full" disabled={processing} data-test="email-password-reset-link-button">
                                    {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                                    {t('auth.forgot.submit')}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <div className="space-x-1 text-center text-sm text-muted-foreground">
                    <span>{t('auth.forgot.return')}</span>
                    <TextLink href={login()}>{t('auth.forgot.logIn')}</TextLink>
                </div>
            </div>
        </>
    );
}

ForgotPassword.layout = {
    title: 'auth.forgot.title',
    description: 'auth.forgot.description',
} satisfies AuthPageLayout;
