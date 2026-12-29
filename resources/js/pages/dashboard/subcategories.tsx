import { Head } from '@inertiajs/react';
import { show, subcategories } from '@/actions/App/Http/Controllers/DashboardController';
import CategoryRing, { type RingSlice } from '@/components/category-ring';
import { SegmentedLinks } from '@/components/segmented-links';
import TextLink from '@/components/text-link';
import { dashboard } from '@/routes';
import { useTranslation } from '@/hooks/use-translation';
import type { PageLayout } from '@/types';

type CategoryOption = {
    id: number;
    name: string;
};

type CurrencyCharts = {
    fixed: RingSlice[];
    variable: RingSlice[];
};

function CurrencyCharts({ label, charts }: { label: string; charts: CurrencyCharts }) {
    const { t } = useTranslation();
    return (
        <section className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold">{label}</h3>
            <div className="grid gap-6 lg:grid-cols-2">
                <CategoryRing title={t('common.fixed')} slices={charts.fixed} emptyLabel={t('common.noSubcategory')} emptyMessage={t('dashboard.emptyCategory')} />
                <CategoryRing title={t('common.variable')} slices={charts.variable} emptyLabel={t('common.noSubcategory')} emptyMessage={t('dashboard.emptyCategory')} />
            </div>
        </section>
    );
}

export default function DashboardSubcategories({ year, month, monthLabel, categoryId, category, categories, soles, dollars }: { year: number; month: string; monthLabel: string; categoryId: number; category: string; categories: CategoryOption[]; soles: CurrencyCharts; dollars: CurrencyCharts }) {
    const { t } = useTranslation();
    return (
        <>
            <Head title={`${category} · ${monthLabel} ${year}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <TextLink href={show.url({ year, month })} className="w-fit text-sm">
                    {t('dashboard.backTo', { period: monthLabel })}
                </TextLink>

                <SegmentedLinks label={t('common.category')} links={categories.map((option) => ({ key: option.id, label: option.name, href: subcategories.url({ year, month, category: option.id }), current: option.id === categoryId }))} />

                <div className="flex flex-col gap-2">
                    <h2 className="text-xl font-semibold tracking-tight">{category}</h2>
                    <p className="text-sm text-muted-foreground">{t('dashboard.subcategoryDescription', { period: `${monthLabel} ${year}` })}</p>
                </div>

                <CurrencyCharts label={t('common.soles')} charts={soles} />
                <CurrencyCharts label={t('common.dollars')} charts={dollars} />
            </div>
        </>
    );
}

DashboardSubcategories.layout = {
    breadcrumbs: [
        {
            title: 'nav.dashboard',
            href: dashboard(),
        },
    ],
} satisfies PageLayout;
