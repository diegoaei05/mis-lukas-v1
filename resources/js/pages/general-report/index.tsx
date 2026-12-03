import { Head, Link } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { Fragment, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { CategoryPill } from '@/lib/category-colors';
import { cn } from '@/lib/utils';
import { index } from '@/routes/general-report';

type MonthAmount = {
    month: number;
    soles: string | null;
    dollars: string | null;
};

type ExpenseMonth = MonthAmount & {
    paid: boolean;
    changed: boolean;
    dashSoles: boolean;
    dashDollars: boolean;
};

type FixedExpense = {
    id: number;
    name: string;
    months: ExpenseMonth[];
};

type FixedExpenseGroup = {
    category: string;
    color: string | null;
    expenses: FixedExpense[];
    totals: MonthAmount[];
};

type VariableSubcategory = {
    id: number;
    name: string;
    months: MonthAmount[];
};

type VariableExpenseGroup = {
    category: string;
    color: string | null;
    subcategories: VariableSubcategory[];
    totals: MonthAmount[];
};

type MonthOption = {
    value: number;
    label: string;
};

function formatAmount(amount: string | null): string {
    if (amount === null) {
        return '';
    }

    return Number(amount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

const monthEdge = 'border-r border-border';

const headerFill = 'bg-[color-mix(in_srgb,var(--muted)_40%,var(--card))]';

const stripeFill = 'bg-[color-mix(in_srgb,var(--muted)_26%,var(--card))]';

const categoryFill = 'bg-[#20252e] text-[#fafafa]';

const sectionFill = 'bg-[#242f41] text-[#fafafa]';

const subtotalText = 'text-[#9dbdff]';

const headerMonth = cn('border-b border-border px-2 py-2 text-center font-semibold text-foreground', headerFill);

const headerCurrency = cn('w-32 border-b border-border px-2 py-1.5 text-center text-xs font-medium text-muted-foreground', headerFill);

function ReportColumns({ months }: { months: MonthOption[] }) {
    return (
        <colgroup>
            <col className="w-64" />
            {months.map((option) => (
                <Fragment key={option.value}>
                    <col className="w-32" />
                    <col className="w-32" />
                </Fragment>
            ))}
        </colgroup>
    );
}

function syncScroll(source: HTMLDivElement, target: HTMLDivElement | null): void {
    if (target === null || target.scrollLeft === source.scrollLeft) {
        return;
    }

    target.scrollLeft = source.scrollLeft;
}

const rowRule = 'border-b border-border';

const stickyName = 'sticky left-0 z-10 w-64 border-r border-border px-3 py-2 text-left whitespace-nowrap';

const headingName = 'sticky left-0 z-10 px-3 py-2 text-left font-semibold whitespace-nowrap';

function amountClass(tone: 'expense' | 'grand' | 'total', changed = false, monthEnd = false, striped = false): string {
    return cn(
        rowRule,
        'px-2 py-2 text-right whitespace-nowrap tabular-nums',
        striped && stripeFill,
        tone === 'grand' && 'bg-grand-total font-normal text-foreground',
        tone === 'total' && 'bg-combined-total font-normal text-combined-total-foreground',
        tone === 'expense' && changed && 'bg-amber-400/40',
        monthEnd && monthEdge,
    );
}

function Amount({ amount, paid = false, dash = false }: { amount: string | null; paid?: boolean; dash?: boolean }) {
    if (dash) {
        return <span>-</span>;
    }

    return (
        <span className="inline-flex items-center justify-end gap-1.5">
            {paid && amount !== null && (
                <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white" role="img" aria-label="Paid">
                    <Check className="size-2.5" strokeWidth={3} aria-hidden />
                </span>
            )}
            {formatAmount(amount)}
        </span>
    );
}

export default function GeneralReportIndex({ groups, totals, variableGroups, variableTotals, combinedTotals, year, years, months }: { groups: FixedExpenseGroup[]; totals: MonthAmount[]; variableGroups: VariableExpenseGroup[]; variableTotals: MonthAmount[]; combinedTotals: MonthAmount[]; year: number; years: number[]; months: MonthOption[] }) {
    const columnCount = 1 + months.length * 2;
    const headerScroll = useRef<HTMLDivElement>(null);
    const bodyScroll = useRef<HTMLDivElement>(null);
    const tableClass = 'w-max min-w-full table-fixed border-separate border-spacing-0 text-sm';

    return (
        <>
            <Head title="General Report" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex w-full flex-col gap-0.5 sm:w-1/2">
                        <h2 className="text-xl font-semibold tracking-tight">General Report</h2>
                        <p className="text-sm text-muted-foreground">Fixed expenses for the year, then each category with its subcategories underneath. A paid fixed month shows a check. A fixed month paid for a different amount is highlighted.</p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2" role="group" aria-label="Year">
                        {years.map((option) => (
                            <Button key={option} variant={option === year ? 'default' : 'outline'} size="sm" asChild>
                                <Link href={index({ query: { year: option } })} preserveScroll aria-current={option === year ? 'page' : undefined}>
                                    {option}
                                </Link>
                            </Button>
                        ))}
                    </div>
                </div>

                <div>
                <div className="sticky top-0 z-30">
                    <div
                        ref={headerScroll}
                        onScroll={(event) => syncScroll(event.currentTarget, bodyScroll.current)}
                        className="overflow-x-auto rounded-t-xl border border-b-0 border-border bg-card [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                        <table className={tableClass}>
                            <ReportColumns months={months} />
                            <thead>
                                <tr>
                                    <th rowSpan={2} className={cn('sticky left-0 z-40 w-64 border-r border-b border-border px-3 py-2', headerFill)}>
                                        <span className="sr-only">Name</span>
                                    </th>
                                    {months.map((option) => (
                                        <th key={option.value} colSpan={2} className={cn(headerMonth, option.value !== 12 && monthEdge)}>
                                            {option.label}
                                        </th>
                                    ))}
                                </tr>
                                <tr>
                                    {months.map((option) => (
                                        <Fragment key={option.value}>
                                            <th className={headerCurrency}>Soles</th>
                                            <th className={cn(headerCurrency, option.value !== 12 && monthEdge)}>Dólares</th>
                                        </Fragment>
                                    ))}
                                </tr>
                            </thead>
                        </table>
                    </div>
                </div>

                <div ref={bodyScroll} onScroll={(event) => syncScroll(event.currentTarget, headerScroll.current)} className="overflow-x-auto rounded-b-xl border border-border bg-card">
                    <table className={tableClass}>
                        <caption className="sr-only">Fixed and variable expenses for {year}</caption>
                        <ReportColumns months={months} />
                        <tbody>
                            <tr>
                                <th className={cn(headingName, sectionFill)}>Fijos</th>
                                <td colSpan={columnCount - 1} className={sectionFill} />
                            </tr>
                            {groups.length === 0 ? (
                                <tr>
                                    <td colSpan={columnCount} className={cn(rowRule, 'px-4 py-6 text-muted-foreground')}>
                                        No fixed expenses for this year.
                                    </td>
                                </tr>
                            ) : (
                                groups.map((group) => (
                                    <Fragment key={group.category}>
                                        <tr>
                                            <th className={cn(headingName, categoryFill)}>
                                                <CategoryPill label={group.category} color={group.color} />
                                            </th>
                                            <td colSpan={columnCount - 1} className={categoryFill} />
                                        </tr>
                                        {group.expenses.map((expense, index) => {
                                            const striped = index % 2 === 1;

                                            return (
                                                <tr key={expense.id}>
                                                    <th className={cn(stickyName, rowRule, striped ? stripeFill : 'bg-card', 'font-medium')}>{expense.name}</th>
                                                    {expense.months.map((cell) => (
                                                        <Fragment key={cell.month}>
                                                            <td className={amountClass('expense', cell.changed && cell.soles !== null, false, striped)}>
                                                                <Amount amount={cell.soles} paid={cell.paid && !cell.changed} dash={cell.dashSoles} />
                                                            </td>
                                                            <td className={amountClass('expense', cell.changed && cell.dollars !== null, cell.month !== 12, striped)}>
                                                                <Amount amount={cell.dollars} paid={cell.paid && !cell.changed} dash={cell.dashDollars} />
                                                            </td>
                                                        </Fragment>
                                                    ))}
                                                </tr>
                                            );
                                        })}
                                        <tr>
                                            <th className={cn(stickyName, rowRule, group.expenses.length % 2 === 1 ? stripeFill : 'bg-card', 'font-bold', subtotalText)}>Subtotal · {group.category}</th>
                                            {group.totals.map((cell) => (
                                                <Fragment key={cell.month}>
                                                    <td className={cn(amountClass('expense', false, false, group.expenses.length % 2 === 1), subtotalText)}>
                                                        <Amount amount={cell.soles} />
                                                    </td>
                                                    <td className={cn(amountClass('expense', false, cell.month !== 12, group.expenses.length % 2 === 1), subtotalText)}>
                                                        <Amount amount={cell.dollars} />
                                                    </td>
                                                </Fragment>
                                            ))}
                                        </tr>
                                    </Fragment>
                                ))
                            )}
                            {groups.length > 0 && (
                                <tr>
                                    <th className={cn(stickyName, rowRule, 'bg-grand-total font-bold text-foreground')}>Subtotal · Fijos</th>
                                    {totals.map((cell) => (
                                        <Fragment key={cell.month}>
                                            <td className={amountClass('grand')}>{formatAmount(cell.soles)}</td>
                                            <td className={amountClass('grand', false, cell.month !== 12)}>{formatAmount(cell.dollars)}</td>
                                        </Fragment>
                                    ))}
                                </tr>
                            )}
                            <tr>
                                <th className={cn(headingName, sectionFill)}>Variables</th>
                                <td colSpan={columnCount - 1} className={sectionFill} />
                            </tr>
                            {variableGroups.length === 0 ? (
                                <tr>
                                    <td colSpan={columnCount} className={cn(rowRule, 'px-4 py-6 text-muted-foreground')}>
                                        No variable expenses for this year.
                                    </td>
                                </tr>
                            ) : (
                                variableGroups.map((group) => (
                                    <Fragment key={`variable-${group.category}`}>
                                        <tr>
                                            <th className={cn(headingName, categoryFill)}>
                                                <CategoryPill label={group.category} color={group.color} />
                                            </th>
                                            <td colSpan={columnCount - 1} className={categoryFill} />
                                        </tr>
                                        {group.subcategories.map((subcategory, index) => {
                                            const striped = index % 2 === 1;

                                            return (
                                                <tr key={subcategory.id}>
                                                    <th className={cn(stickyName, rowRule, striped ? stripeFill : 'bg-card', 'font-medium')}>{subcategory.name}</th>
                                                    {subcategory.months.map((cell) => (
                                                        <Fragment key={cell.month}>
                                                            <td className={amountClass('expense', false, false, striped)}>
                                                                <Amount amount={cell.soles} />
                                                            </td>
                                                            <td className={amountClass('expense', false, cell.month !== 12, striped)}>
                                                                <Amount amount={cell.dollars} />
                                                            </td>
                                                        </Fragment>
                                                    ))}
                                                </tr>
                                            );
                                        })}
                                        <tr>
                                            <th className={cn(stickyName, rowRule, group.subcategories.length % 2 === 1 ? stripeFill : 'bg-card', 'font-bold', subtotalText)}>Subtotal · {group.category}</th>
                                            {group.totals.map((cell) => (
                                                <Fragment key={cell.month}>
                                                    <td className={cn(amountClass('expense', false, false, group.subcategories.length % 2 === 1), subtotalText)}>
                                                        <Amount amount={cell.soles} />
                                                    </td>
                                                    <td className={cn(amountClass('expense', false, cell.month !== 12, group.subcategories.length % 2 === 1), subtotalText)}>
                                                        <Amount amount={cell.dollars} />
                                                    </td>
                                                </Fragment>
                                            ))}
                                        </tr>
                                    </Fragment>
                                ))
                            )}
                            {variableGroups.length > 0 && (
                                <tr>
                                    <th className={cn(stickyName, rowRule, 'bg-grand-total font-bold text-foreground')}>Subtotal · Variables</th>
                                    {variableTotals.map((cell) => (
                                        <Fragment key={cell.month}>
                                            <td className={amountClass('grand')}>{formatAmount(cell.soles)}</td>
                                            <td className={amountClass('grand', false, cell.month !== 12)}>{formatAmount(cell.dollars)}</td>
                                        </Fragment>
                                    ))}
                                </tr>
                            )}
                            <tr>
                                <th className={cn(stickyName, rowRule, 'bg-combined-total font-bold text-combined-total-foreground')}>Total</th>
                                {combinedTotals.map((cell) => (
                                    <Fragment key={cell.month}>
                                        <td className={amountClass('total')}>{formatAmount(cell.soles)}</td>
                                        <td className={amountClass('total', false, cell.month !== 12)}>{formatAmount(cell.dollars)}</td>
                                    </Fragment>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
                </div>
            </div>
        </>
    );
}

GeneralReportIndex.layout = {
    breadcrumbs: [
        {
            title: 'General Report',
            href: index(),
        },
    ],
};
