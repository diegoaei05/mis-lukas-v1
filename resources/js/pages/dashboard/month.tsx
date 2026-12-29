import { Head, router } from '@inertiajs/react';
import { show, subcategories } from '@/actions/App/Http/Controllers/DashboardController';
import CategoryRing, { type RingSlice } from '@/components/category-ring';
import { SegmentedLinks } from '@/components/segmented-links';
import TextLink from '@/components/text-link';
import { dashboard } from '@/routes';
import { useTranslation } from '@/hooks/use-translation';
import type { PageLayout } from '@/types';

type CurrencyCharts = {
    fixed: RingSlice[];
    variable: RingSlice[];
};

function CurrencyCharts({ label, charts, year, month }: { label: string; charts: CurrencyCharts; year: number; month: string }) {
    const { t } = useTranslation();
    const openCategory = (slice: RingSlice) => {
        if (slice.id === null) {
            return;
        }

        router.get(subcategories.url({ year, month, category: slice.id }));
    };

    return (
        <section className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold">{label}</h3>
            <div className="grid gap-6 lg:grid-cols-2">
                <CategoryRing title={t('common.fixed')} slices={charts.fixed} emptyMessage={t('dashboard.emptyFixed')} onSlice={openCategory} />
                <CategoryRing title={t('common.variable')} slices={charts.variable} emptyMessage={t('dashboard.emptyVariable')} onSlice={openCategory} />
            </div>
        </section>
    );
}

export default function DashboardMonth({ year, month, monthLabel, months, soles, dollars }: { year: number; month: string; monthLabel: string; months: { value: string; label: string }[]; soles: CurrencyCharts; dollars: CurrencyCharts }) {
    const { t } = useTranslation();
    return (
        <>
            <Head title={`${monthLabel} ${year}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <TextLink href={dashboard.url({ query: { year } })} className="w-fit text-sm">
                    {t('dashboard.backTo', { period: year })}
                </TextLink>

                <SegmentedLinks label={t('common.month')} links={months.map((option) => ({ key: option.value, label: option.label, href: show.url({ year, month: option.value }), current: option.value === month }))} />

                <div className="flex flex-col gap-2">
                    <h2 className="text-xl font-semibold tracking-tight">
                        {monthLabel} {year}
                    </h2>
                    <p className="text-sm text-muted-foreground">{t('dashboard.monthDescription')}</p>
                </div>

                <CurrencyCharts label={t('common.soles')} charts={soles} year={year} month={month} />
                <CurrencyCharts label={t('common.dollars')} charts={dollars} year={year} month={month} />
            </div>
        </>
    );
}

DashboardMonth.layout = {
    breadcrumbs: [
        {
            title: 'nav.dashboard',
            href: dashboard(),
        },
    ],
} satisfies PageLayout;
