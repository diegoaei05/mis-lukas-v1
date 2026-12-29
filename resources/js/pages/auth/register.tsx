import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { fieldErrorProps } from '@/lib/field-error';
import { login } from '@/routes';
import { store } from '@/routes/register';
import { useTranslation } from '@/hooks/use-translation';
import type { AuthPageLayout } from '@/types';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    const { t } = useTranslation();
    return (
        <>
            <Head title={t('auth.register.head')} />
            <Form {...store.form()} resetOnSuccess={['password', 'password_confirmation']} disableWhileProcessing className="flex flex-col gap-6">
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
                            <div className="grid gap-2">
                                <Label htmlFor="name">{t('common.name')}</Label>
                                <Input id="name" type="text" required autoFocus tabIndex={1} autoComplete="name" name="name" placeholder={t('auth.fullName')} {...fieldErrorProps('name-error', errors.name)} />
                                <InputError id="name-error" message={errors.name} className="mt-2" />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">{t('auth.email')}</Label>
                                <Input id="email" type="email" required tabIndex={2} autoComplete="email" name="email" placeholder={t('auth.emailPlaceholder')} {...fieldErrorProps('email-error', errors.email)} />
                                <InputError id="email-error" message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password">{t('auth.password')}</Label>
                                <PasswordInput id="password" required tabIndex={3} autoComplete="new-password" name="password" placeholder={t('auth.password')} passwordrules={passwordRules} {...fieldErrorProps('password-error', errors.password)} />
                                <InputError id="password-error" message={errors.password} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password_confirmation">{t('auth.confirm.title')}</Label>
                                <PasswordInput id="password_confirmation" required tabIndex={4} autoComplete="new-password" name="password_confirmation" placeholder={t('auth.confirm.title')} passwordrules={passwordRules} {...fieldErrorProps('password_confirmation-error', errors.password_confirmation)} />
                                <InputError id="password_confirmation-error" message={errors.password_confirmation} />
                            </div>

                            <Button type="submit" className="mt-2 w-full" tabIndex={5} data-test="register-user-button">
                                {processing && <Spinner />}
                                {t('auth.register.submit')}
                            </Button>
                        </div>

                        <div className="text-center text-sm text-muted-foreground">
                            {t('auth.alreadyHaveAccount')}{' '}
                            <TextLink href={login()} tabIndex={6}>
                                {t('auth.login.submit')}
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'auth.register.title',
    description: 'auth.register.description',
} satisfies AuthPageLayout;
