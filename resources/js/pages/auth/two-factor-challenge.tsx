import { Form, Head, setLayoutProps } from '@inertiajs/react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { fieldErrorProps } from '@/lib/field-error';
import { store } from '@/routes/two-factor/login';
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/lib/translations/en';

export default function TwoFactorChallenge() {
    const { t } = useTranslation();
    const [showRecoveryInput, setShowRecoveryInput] = useState<boolean>(false);
    const [code, setCode] = useState<string>('');

    const authConfigContent = useMemo<{
        title: TranslationKey;
        description: TranslationKey;
        toggleText: TranslationKey;
    }>(() => {
        if (showRecoveryInput) {
            return {
                title: 'auth.challenge.recovery.title',
                description: 'auth.challenge.recovery.description',
                toggleText: 'auth.challenge.recovery.toggle',
            };
        }

        return {
            title: 'auth.challenge.code.title',
            description: 'auth.challenge.code.description',
            toggleText: 'auth.challenge.code.toggle',
        };
    }, [showRecoveryInput]);

    setLayoutProps({
        title: authConfigContent.title,
        description: authConfigContent.description,
    });

    const toggleRecoveryMode = (clearErrors: () => void): void => {
        setShowRecoveryInput(!showRecoveryInput);
        clearErrors();
        setCode('');
    };

    return (
        <>
            <Head title={t('twoFactor.title')} />

            <div className="space-y-6">
                <Form {...store.form()} className="space-y-4" resetOnError resetOnSuccess={!showRecoveryInput}>
                    {({ errors, processing, clearErrors }) => (
                        <>
                            {showRecoveryInput ? (
                                <>
                                    <Input name="recovery_code" type="text" placeholder={t('auth.challenge.recovery.placeholder')} autoFocus={showRecoveryInput} required {...fieldErrorProps('recovery-code-error', errors.recovery_code)} />
                                    <InputError id="recovery-code-error" message={errors.recovery_code} />
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center space-y-3 text-center">
                                    <div className="flex w-full items-center justify-center">
                                        <InputOTP name="code" maxLength={OTP_MAX_LENGTH} value={code} onChange={(value) => setCode(value)} disabled={processing} pattern={REGEXP_ONLY_DIGITS} autoFocus {...fieldErrorProps('code-error', errors.code)}>
                                            <InputOTPGroup>
                                                {Array.from({ length: OTP_MAX_LENGTH }, (_, index) => (
                                                    <InputOTPSlot key={index} index={index} />
                                                ))}
                                            </InputOTPGroup>
                                        </InputOTP>
                                    </div>
                                    <InputError id="code-error" message={errors.code} />
                                </div>
                            )}

                            <Button type="submit" className="w-full" disabled={processing}>
                                {t('common.continue')}
                            </Button>

                            <div className="text-center text-sm text-muted-foreground">
                                <span>{t('auth.challenge.or')} </span>
                                <button type="button" className="cursor-pointer text-foreground underline decoration-link-underline underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current!" onClick={() => toggleRecoveryMode(clearErrors)}>
                                    {t(authConfigContent.toggleText)}
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
