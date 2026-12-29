import { AlertCircleIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/lib/translations/en';

export default function AlertError({ errors, title }: { errors: TranslationKey[]; title?: string }) {
    const { t } = useTranslation();
    return (
        <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>{title || t('common.somethingWrong')}</AlertTitle>
            <AlertDescription>
                <ul className="list-inside list-disc text-sm">
                    {Array.from(new Set(errors)).map((error, index) => (
                        <li key={index}>{t(error)}</li>
                    ))}
                </ul>
            </AlertDescription>
        </Alert>
    );
}
