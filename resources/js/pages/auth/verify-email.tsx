// Components
import { Form, Head } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';
import { useTranslation } from '@/hooks/use-translation';
import type { AuthPageLayout } from '@/types';

export default function VerifyEmail({ status }: { status?: string }) {
    const { t } = useTranslation();
    return (
        <>
            <Head title={t('auth.verify.title')} />

            {status === 'verification-link-sent' && <div className="mb-4 text-center text-sm font-medium text-success">{t('auth.verify.sent')}</div>}

            <Form {...send.form()} className="space-y-6 text-center">
                {({ processing }) => (
                    <>
                        <Button disabled={processing} variant="secondary">
                            {processing && <Spinner />}
                            {t('auth.verify.resend')}
                        </Button>

                        <TextLink href={logout()} className="mx-auto block text-sm">
                            {t('nav.logOut')}
                        </TextLink>
                    </>
                )}
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: 'auth.verify.title',
    description: 'auth.verify.description',
} satisfies AuthPageLayout;
