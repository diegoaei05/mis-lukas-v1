import { LanguageSwitch } from '@/components/language-switch';
import { useTranslation } from '@/hooks/use-translation';
import AuthLayoutTemplate from '@/layouts/auth/auth-simple-layout';
import type { AuthPageLayout } from '@/types';

export default function AuthLayout({ title, description, children }: Partial<AuthPageLayout> & { children: React.ReactNode }) {
    const { t } = useTranslation();

    return (
        <>
            <LanguageSwitch className="absolute top-4 right-4" />
            <AuthLayoutTemplate title={title && t(title)} description={description && t(description)}>
                {children}
            </AuthLayoutTemplate>
        </>
    );
}
