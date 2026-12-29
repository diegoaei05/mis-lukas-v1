import type { ReactNode } from 'react';
import type { TranslationKey } from '@/lib/translations/en';
import type { BreadcrumbItem } from '@/types/navigation';

export type AppLayoutProps = {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
};

/** What a page sets on the app layout. */
export type PageLayout = {
    breadcrumbs: BreadcrumbItem[];
};

/** What a page sets on the auth layout. */
export type AuthPageLayout = {
    title: TranslationKey;
    description: TranslationKey;
};

export type AppVariant = 'header' | 'sidebar';

export type FlashToast = {
    type: 'success' | 'info' | 'warning' | 'error';
    message: string;
};

export type AuthLayoutProps = {
    children?: ReactNode;
    name?: string;
    title?: string;
    description?: string;
};
