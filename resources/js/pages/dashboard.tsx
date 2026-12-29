import { Head, router } from '@inertiajs/react';
import { BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { show } from '@/actions/App/Http/Controllers/DashboardController';
import { YearSwitcher } from '@/components/year-switcher';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { dashboard } from '@/routes';
import { useTranslation } from '@/hooks/use-translation';
import type { PageLayout } from '@/types';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

type MonthTotal = {
    month: number;
    label: string;
    soles: string;
    dollars: string;
};

function formatAmount(amount: number): string {
    return amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

const chartColorNames = ['chart-fixed', 'chart-variable', 'chart-text', 'chart-grid'] as const;

function StackedCurrencyChart({ title, year, currency, fixedMonths, variableMonths }: { title: string; year: number; currency: 'soles' | 'dollars'; fixedMonths: MonthTotal[]; variableMonths: MonthTotal[] }) {
    const { t } = useTranslation();
    const colors = useThemeColors(chartColorNames);
    const fixed = fixedMonths.map((month) => Number(month[currency]));
    const variables = variableMonths.map((month) => Number(month[currency]));
    const hasExpenses = [...fixed, ...variables].some((amount) => amount > 0);

    return (
        <section className="rounded-(--radius-surface) border border-border bg-card p-4">
            <h3 className="mb-4 text-base font-semibold">{title}</h3>

            {!hasExpenses && <p className="mb-4 text-sm text-muted-foreground">{t('dashboard.emptyYear', { currency: title })}</p>}

            <div className="h-80">
                <Bar
                    data={{
                        labels: fixedMonths.map((month) => month.label.slice(0, 3)),
                        datasets: [
                            {
                                label: t('common.fixed'),
                                data: fixed,
                                backgroundColor: colors['chart-fixed'],
                            },
                            {
                                label: t('common.variable'),
                                data: variables,
                                backgroundColor: colors['chart-variable'],
                            },
                        ],
                    }}
                    options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        interaction: {
                            mode: 'index',
                            intersect: false,
                        },
                        plugins: {
                            legend: {
                                labels: { color: colors['chart-text'] },
                            },
                            tooltip: {
                                callbacks: {
                                    title: (items) => fixedMonths[items[0]?.dataIndex ?? 0]?.label ?? '',
                                    label: (item) => `${item.dataset.label}: ${formatAmount(Number(item.raw))}`,
                                },
                            },
                        },
                        onClick: (_event, elements) => {
                            const month = fixedMonths[elements[0]?.index ?? -1]?.month;

                            if (month === undefined) {
                                return;
                            }

                            const slug = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'][month - 1];

                            if (slug === undefined) {
                                return;
                            }

                            router.get(show.url({ year, month: slug }));
                        },
                        onHover: (event, elements) => {
                            const target = event.native?.target;

                            if (target instanceof HTMLElement) {
                                target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
                            }
                        },
                        scales: {
                            x: {
                                stacked: true,
                                ticks: { color: colors['chart-text'] },
                                grid: { color: colors['chart-grid'] },
                            },
                            y: {
                                stacked: true,
                                beginAtZero: true,
                                ticks: { color: colors['chart-text'] },
                                grid: { color: colors['chart-grid'] },
                            },
                        },
                    }}
                    aria-label={t('dashboard.chartLabel', { currency: title, year })}
                />
            </div>
        </section>
    );
}

export default function Dashboard({ year, years, fixedMonths, variableMonths }: { year: number; years: number[]; fixedMonths: MonthTotal[]; variableMonths: MonthTotal[] }) {
    const { t } = useTranslation();
    return (
        <>
            <Head title={t('nav.dashboard')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex w-full flex-col gap-0.5 sm:w-1/2">
                        <h2 className="text-xl font-semibold tracking-tight">{t('nav.dashboard')}</h2>
                        <p className="text-sm text-muted-foreground">{t('dashboard.description')}</p>
                    </div>

                    <YearSwitcher year={year} years={years} hrefForYear={(option) => dashboard({ query: { year: option } })} />
                </div>

                <StackedCurrencyChart title={t('common.soles')} year={year} currency="soles" fixedMonths={fixedMonths} variableMonths={variableMonths} />
                <StackedCurrencyChart title={t('common.dollars')} year={year} currency="dollars" fixedMonths={fixedMonths} variableMonths={variableMonths} />
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'nav.dashboard',
            href: dashboard(),
        },
    ],
} satisfies PageLayout;
