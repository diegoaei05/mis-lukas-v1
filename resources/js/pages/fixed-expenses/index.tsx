import { Form, Head, Link, router } from '@inertiajs/react';
import { Check, Plus, Undo2 } from 'lucide-react';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import FixedExpenseController from '@/actions/App/Http/Controllers/FixedExpenseController';
import FixedExpensePositionController from '@/actions/App/Http/Controllers/FixedExpensePositionController';
import FixedExpensePaymentController from '@/actions/App/Http/Controllers/FixedExpensePaymentController';
import { FixedExpenseAmounts, type FixedExpenseAmount } from '@/components/fixed-expense-amounts';
import InputError from '@/components/input-error';
import { MonthChip } from '@/components/month-chip';
import { MoveButtons } from '@/components/move-buttons';
import { PaidStatusIcon } from '@/components/paid-status-icon';
import { Button, PendingButton } from '@/components/ui/button';
import { EditIconButton, IconButton } from '@/components/ui/icon-button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { YearSwitcher } from '@/components/year-switcher';
import { CategoryPill } from '@/lib/category-colors';
import { fieldErrorProps } from '@/lib/field-error';
import { cn } from '@/lib/utils';
import { index as categoriesIndex } from '@/routes/categories';
import { index as expenseTypesIndex } from '@/routes/expense-types';
import { index } from '@/routes/fixed-expenses';
import { useTranslation } from '@/hooks/use-translation';
import type { PageLayout } from '@/types';

type FixedExpenseRow = {
    id: number;
    name: string;
    type: string;
    expenseTypeId: number;
    category: string;
    categoryId: number;
    categoryColor: string | null;
    subcategory: string;
    subcategoryId: number;
    currency: string;
    amount: string | null;
    soles: string | null;
    dollars: string | null;
    paidAmount: string | null;
    active: boolean;
    status: string;
    amounts: FixedExpenseAmount[];
    endedYear: number | null;
    endedMonth: number | null;
};

type ExpenseTypeOption = {
    id: number;
    acronym: string;
    description: string;
};

type SubcategoryOption = {
    id: number;
    name: string;
};

type CategoryOption = {
    id: number;
    name: string;
    subcategories: SubcategoryOption[];
};

function groupedExpenses(expenses: FixedExpenseRow[]): {
    category: string;
    color: string | null;
    expenses: FixedExpenseRow[];
}[] {
    const groups = new Map<string, FixedExpenseRow[]>();

    for (const expense of expenses) {
        const rows = groups.get(expense.category) ?? [];
        rows.push(expense);
        groups.set(expense.category, rows);
    }

    return [...groups.entries()].map(([category, rows]) => ({
        category,
        color: rows[0]?.categoryColor ?? null,
        expenses: rows,
    }));
}

type MonthOption = {
    value: number;
    label: string;
    short: string;
};

type CurrencyOption = {
    value: string;
    label: string;
};

function PaymentCells({ expense, month, year, children }: { expense: FixedExpenseRow; month: number; year: number; children: ReactNode }) {
    const { t } = useTranslation();
    const [processing, setProcessing] = useState(false);
    const formId = `pay-fixed-expense-${expense.id}`;

    return (
        <>
            <td className="px-4 py-3 text-center tabular-nums">
                {expense.paidAmount ? (
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                        <PaidStatusIcon />
                        {expense.paidAmount}
                    </span>
                ) : expense.active ? (
                    <Form
                        key={`${year}-${month}-${expense.amount}`}
                        {...FixedExpensePaymentController.store.form(expense.id)}
                        id={formId}
                        errorBag={`payment-${expense.id}`}
                        disableWhileProcessing
                        onStart={() => setProcessing(true)}
                        onFinish={() => setProcessing(false)}
                        className="mx-auto grid w-full max-w-28 gap-2 text-left"
                    >
                        {({ errors }) => (
                            <>
                                <input type="hidden" name="month" value={month} />
                                <input type="hidden" name="year" value={year} />
                                <Input
                                    name="amount"
                                    type="text"
                                    inputMode="decimal"
                                    required
                                    defaultValue={expense.amount ?? ''}
                                    aria-label={t('fixed.paidAmount', { name: expense.name })}
                                    className="w-full text-center"
                                    data-test={`pay-fixed-expense-amount-${expense.id}`}
                                    {...fieldErrorProps(`pay-fixed-expense-${expense.id}-error`, errors.amount ?? errors.month)}
                                />
                                <InputError id={`pay-fixed-expense-${expense.id}-error`} message={errors.amount ?? errors.month} />
                            </>
                        )}
                    </Form>
                ) : (
                    <span>-</span>
                )}
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
                <div className="flex items-center justify-end gap-2">
                    {expense.paidAmount ? (
                        <Form {...FixedExpensePaymentController.destroy.form(expense.id)} errorBag={`payment-${expense.id}`} disableWhileProcessing className="flex items-center justify-end">
                            {({ processing: clearing }) => (
                                <>
                                    <input type="hidden" name="month" value={month} />
                                    <input type="hidden" name="year" value={year} />
                                    <IconButton icon={Undo2} tooltip={t('common.clear')} type="submit" pending={clearing} aria-label={t('fixed.clearPayment', { name: expense.name })} data-test={`clear-fixed-expense-${expense.id}`} />
                                </>
                            )}
                        </Form>
                    ) : expense.active ? (
                        <IconButton icon={Check} tooltip={t('fixed.markPaid')} type="submit" form={formId} variant="success" pending={processing} aria-label={t('fixed.markPaidNamed', { name: expense.name })} data-test={`pay-fixed-expense-${expense.id}`} />
                    ) : (
                        <IconButton icon={Check} tooltip={t('fixed.notThisMonth')} variant="secondary" disabled aria-label={t('fixed.notThisMonthNamed', { name: expense.name })} data-test={`pay-fixed-expense-ended-${expense.id}`} />
                    )}
                    {children}
                </div>
            </td>
        </>
    );
}

function StartFields({ months, month, year, error }: { months: MonthOption[]; month: number; year: number; error?: string }) {
    const { t } = useTranslation();
    const [selectedMonth, setSelectedMonth] = useState(String(month));

    return (
        <fieldset className="grid grid-cols-[minmax(0,1fr)] content-start gap-2 xl:col-span-2">
            <Label htmlFor="fixed-expense-start-month">{t('fixed.firstMonth')}</Label>
            <input type="hidden" name="started_month" value={selectedMonth} />
            <div className="grid grid-cols-2 gap-2">
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger id="fixed-expense-start-month" className="w-full" {...fieldErrorProps('fixed-expense-start-error', error)}>
                        <SelectValue placeholder={t('common.month')} />
                    </SelectTrigger>
                    <SelectContent>
                        {months.map((option) => (
                            <SelectItem key={option.value} value={String(option.value)}>
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Input name="started_year" type="number" required min={2000} max={2100} defaultValue={year} aria-label={t('fixed.firstMonthYear')} {...fieldErrorProps('fixed-expense-start-error', error)} />
            </div>
            <InputError id="fixed-expense-start-error" message={error} />
        </fieldset>
    );
}

function showPeriod(nextMonth: string, nextYear: string): void {
    router.get(
        index.url({
            query: {
                month: nextMonth,
                year: nextYear,
            },
        }),
        {},
        {
            preserveScroll: true,
            preserveState: true,
        },
    );
}

export default function FixedExpensesIndex({
    fixedExpenses,
    expenseTypes,
    categories,
    month,
    year,
    years,
    months,
    currencies,
}: {
    fixedExpenses: FixedExpenseRow[];
    expenseTypes: ExpenseTypeOption[];
    categories: CategoryOption[];
    month: number;
    year: number;
    years: number[];
    months: MonthOption[];
    currencies: CurrencyOption[];
}) {
    const { t } = useTranslation();
    const [expenseTypeId, setExpenseTypeId] = useState(expenseTypes[0] ? String(expenseTypes[0].id) : '');
    const [categoryId, setCategoryId] = useState(categories[0] ? String(categories[0].id) : '');
    const [subcategoryId, setSubcategoryId] = useState(categories[0]?.subcategories[0] ? String(categories[0].subcategories[0].id) : '');
    const [currency, setCurrency] = useState(currencies[0]?.value ?? 'pen');
    const [editing, setEditing] = useState<FixedExpenseRow | null>(null);
    const [editExpenseTypeId, setEditExpenseTypeId] = useState('');
    const [editCategoryId, setEditCategoryId] = useState('');
    const [editSubcategoryId, setEditSubcategoryId] = useState('');
    const [editCurrency, setEditCurrency] = useState('pen');

    const selectedCategory = categories.find((category) => String(category.id) === categoryId) ?? null;
    const subcategories = selectedCategory?.subcategories ?? [];
    const editCategory = categories.find((category) => String(category.id) === editCategoryId) ?? null;
    const editSubcategories = editCategory?.subcategories ?? [];

    function openEditor(expense: FixedExpenseRow): void {
        setEditing(expense);
        setEditExpenseTypeId(String(expense.expenseTypeId));
        setEditCategoryId(String(expense.categoryId));
        setEditSubcategoryId(String(expense.subcategoryId));
        setEditCurrency(expense.currency);
    }

    useEffect(() => {
        const options = categories.find((category) => String(category.id) === categoryId)?.subcategories ?? [];

        if (options.some((subcategory) => String(subcategory.id) === subcategoryId)) {
            return;
        }

        setSubcategoryId(options[0] ? String(options[0].id) : '');
    }, [categories, categoryId, subcategoryId]);

    useEffect(() => {
        if (editing === null) {
            return;
        }

        const options = categories.find((category) => String(category.id) === editCategoryId)?.subcategories ?? [];

        if (options.some((subcategory) => String(subcategory.id) === editSubcategoryId)) {
            return;
        }

        setEditSubcategoryId(options[0] ? String(options[0].id) : '');
    }, [categories, editCategoryId, editSubcategoryId, editing]);

    const canRecord = expenseTypes.length > 0 && categories.length > 0;
    const billGroups = groupedExpenses(fixedExpenses);
    const periodLabel = months.find((option) => option.value === month)?.label ?? '';

    return (
        <>
            <Head title={t('nav.fixedExpenses')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex w-full flex-col gap-0.5 sm:w-1/2">
                        <h2 className="text-xl font-semibold tracking-tight">{t('nav.fixedExpenses')}</h2>
                        <p className="text-sm text-muted-foreground">{t('fixed.description')}</p>
                    </div>

                    <YearSwitcher year={year} years={years} hrefForYear={(option) => index({ query: { month, year: option } })} />
                </div>

                <section className="rounded-(--radius-surface) border border-border bg-card" aria-labelledby="new-fixed-expense-heading">
                    <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                        <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
                            <Plus className="size-4" />
                        </span>
                        <h3 id="new-fixed-expense-heading" className="text-sm font-semibold">
                            {t('fixed.new')}
                        </h3>
                        <span className="text-xs text-muted-foreground">· {t('fixed.appliesFrom')}</span>
                    </div>
                    <div className="p-4">
                        {canRecord ? (
                            <Form {...FixedExpenseController.store.form()} errorBag="createFixedExpense" resetOnSuccess={['name', 'amount']} disableWhileProcessing className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(5,minmax(0,1fr))_auto]">
                                {({ errors, processing }) => (
                                    <>
                                        <input type="hidden" name="expense_type_id" value={expenseTypeId} />
                                        <input type="hidden" name="category_id" value={categoryId} />
                                        <input type="hidden" name="subcategory_id" value={subcategoryId} />
                                        <input type="hidden" name="currency" value={currency} />
                                        <input type="hidden" name="view_month" value={month} />
                                        <input type="hidden" name="view_year" value={year} />

                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2 sm:col-span-2 xl:col-span-3">
                                            <Label htmlFor="fixed-expense-name">{t('common.name')}</Label>
                                            <Input id="fixed-expense-name" name="name" required maxLength={255} placeholder="Netflix" data-test="fixed-expense-name" {...fieldErrorProps('fixed-expense-name-error', errors.name)} />
                                            <InputError id="fixed-expense-name-error" message={errors.name} />
                                        </div>

                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2 xl:col-span-2">
                                            <Label htmlFor="fixed-expense-amount">{t('fixed.usualAmount')}</Label>
                                            <Input id="fixed-expense-amount" name="amount" type="text" inputMode="decimal" required placeholder="45.00" data-test="fixed-expense-amount" {...fieldErrorProps('fixed-expense-amount-error', errors.amount)} />
                                            <InputError id="fixed-expense-amount-error" message={errors.amount} />
                                        </div>

                                        <div className="flex items-start sm:pt-5.5">
                                            <PendingButton type="submit" pending={processing} pendingLabel={t('common.adding')} data-test="create-fixed-expense-button">
                                                {t('expenses.add')}
                                            </PendingButton>
                                        </div>

                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2 sm:col-start-1 xl:col-start-auto">
                                            <Label htmlFor="fixed-expense-type">{t('common.type')}</Label>
                                            <Select value={expenseTypeId} onValueChange={setExpenseTypeId}>
                                                <SelectTrigger id="fixed-expense-type" className="w-full" {...fieldErrorProps('fixed-expense-type-error', errors.expense_type_id)}>
                                                    <SelectValue placeholder={t('common.type')} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {expenseTypes.map((expenseType) => (
                                                        <SelectItem key={expenseType.id} value={String(expenseType.id)}>
                                                            {expenseType.acronym} — {expenseType.description}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <InputError id="fixed-expense-type-error" message={errors.expense_type_id} />
                                        </div>

                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                            <Label htmlFor="fixed-expense-currency">{t('common.currency')}</Label>
                                            <Select value={currency} onValueChange={setCurrency}>
                                                <SelectTrigger id="fixed-expense-currency" className="w-full" {...fieldErrorProps('fixed-expense-currency-error', errors.currency)}>
                                                    <SelectValue placeholder={t('common.currency')} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {currencies.map((option) => (
                                                        <SelectItem key={option.value} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <InputError id="fixed-expense-currency-error" message={errors.currency} />
                                        </div>

                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                            <Label htmlFor="fixed-expense-category">{t('common.category')}</Label>
                                            <Select value={categoryId} onValueChange={setCategoryId}>
                                                <SelectTrigger id="fixed-expense-category" className="w-full" {...fieldErrorProps('fixed-expense-category-error', errors.category_id)}>
                                                    <SelectValue placeholder={t('common.category')} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {categories.map((category) => (
                                                        <SelectItem key={category.id} value={String(category.id)}>
                                                            {category.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <InputError id="fixed-expense-category-error" message={errors.category_id} />
                                        </div>

                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                            <Label htmlFor="fixed-expense-subcategory">{t('common.subcategory')}</Label>
                                            <Select value={subcategoryId === '' ? undefined : subcategoryId} onValueChange={setSubcategoryId} disabled={subcategories.length === 0}>
                                                <SelectTrigger id="fixed-expense-subcategory" className="w-full" {...fieldErrorProps('fixed-expense-subcategory-error', errors.subcategory_id)}>
                                                    <SelectValue placeholder={t('common.subcategory')} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {subcategories.map((subcategory) => (
                                                        <SelectItem key={subcategory.id} value={String(subcategory.id)}>
                                                            {subcategory.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <InputError id="fixed-expense-subcategory-error" message={errors.subcategory_id} />
                                        </div>

                                        <StartFields key={`${year}-${month}`} months={months} month={month} year={year} error={errors.started_month ?? errors.started_year} />
                                    </>
                                )}
                            </Form>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                {expenseTypes.length === 0 && (
                                    <>
                                        <Link href={expenseTypesIndex()} className="font-medium text-foreground underline-offset-4 hover:underline">
                                            {t('expenses.createType')}
                                        </Link>{' '}
                                    </>
                                )}
                                {expenseTypes.length === 0 && categories.length === 0 && `${t('fixed.and')} `}
                                {categories.length === 0 && (
                                    <>
                                        <Link href={categoriesIndex()} className="font-medium text-foreground underline-offset-4 hover:underline">
                                            {t('fixed.createCategory')}
                                        </Link>{' '}
                                    </>
                                )}
                                {t('fixed.before')}
                            </p>
                        )}
                    </div>
                </section>

                <section className="rounded-(--radius-surface) border border-border bg-card" aria-labelledby="fixed-expense-list-heading">
                    <div className="flex flex-col gap-3 border-b border-border px-4 py-3">
                        <h3 id="fixed-expense-list-heading" className="text-sm font-semibold">
                            {periodLabel} {year} <span className="font-normal text-muted-foreground">· {t(fixedExpenses.length === 1 ? 'fixed.count.one' : 'fixed.count.other', { count: fixedExpenses.length })}</span>
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('common.month')}>
                            <span className="mr-1 text-xs text-muted-foreground">{t('common.month')}</span>
                            {months.map((option) => (
                                <MonthChip key={option.value} active={option.value === month} onClick={() => showPeriod(String(option.value), String(year))}>
                                    {option.short}
                                </MonthChip>
                            ))}
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[60rem] table-fixed text-sm">
                            <caption className="sr-only">{t('fixed.caption', { period: `${periodLabel} ${year}` })}</caption>
                            <colgroup>
                                <col className="w-[13%]" />
                                <col className="w-[6%]" />
                                <col className="w-[15%]" />
                                <col className="w-[15%]" />
                                <col className="w-[8%]" />
                                <col className="w-[8%]" />
                                <col className="w-[13%]" />
                                <col className="w-[22%]" />
                            </colgroup>
                            <thead className="border-b border-border bg-muted/40 text-left">
                                <tr>
                                    <th className="px-4 py-3 font-medium">{t('common.name')}</th>
                                    <th className="px-4 py-3 font-medium">{t('common.type')}</th>
                                    <th className="px-4 py-3 font-medium">{t('common.subcategory')}</th>
                                    <th className="px-4 py-3 font-medium">{t('common.status')}</th>
                                    <th className="px-4 py-3 text-center font-medium">{t('common.soles')}</th>
                                    <th className="px-4 py-3 text-center font-medium">{t('common.dollars')}</th>
                                    <th className="px-4 py-3 text-center font-medium">{t('common.paid')}</th>
                                    <th className="px-4 py-3 font-medium">
                                        <span className="sr-only">{t('fixed.payment')}</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {billGroups.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-6 text-muted-foreground">
                                            {t('fixed.empty')}
                                        </td>
                                    </tr>
                                ) : (
                                    billGroups.map((group) => (
                                        <Fragment key={group.category}>
                                            <tr>
                                                <th colSpan={8} className="bg-muted/40 px-4 py-2 text-left font-semibold">
                                                    <CategoryPill label={group.category} color={group.color} />
                                                </th>
                                            </tr>
                                            {group.expenses.map((expense, position) => (
                                                <tr key={expense.id} className="border-b border-border last:border-b-0">
                                                    <td className="px-4 py-3 font-medium">{expense.name}</td>
                                                    <td className="px-4 py-3">{expense.type}</td>
                                                    <td className="px-4 py-3">{expense.subcategory}</td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <span className="inline-flex items-center gap-2">
                                                            <span className={cn('size-3 shrink-0 rounded-full', expense.endedYear === null && expense.active ? 'bg-success' : 'bg-muted-foreground')} aria-hidden />
                                                            {expense.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center tabular-nums">{!expense.active && expense.currency === 'pen' ? '-' : expense.soles}</td>
                                                    <td className="px-4 py-3 text-center tabular-nums">{!expense.active && expense.currency === 'usd' ? '-' : expense.dollars}</td>
                                                    <PaymentCells expense={expense} month={month} year={year}>
                                                        <MoveButtons form={FixedExpensePositionController.update.form(expense.id)} name={expense.name} isFirst={position === 0} isLast={position === group.expenses.length - 1} size="icon" testId={`fixed-expense-${expense.id}`} />
                                                        <EditIconButton onClick={() => openEditor(expense)} aria-label={t('common.editNamed', { name: expense.name })} data-test={`edit-fixed-expense-${expense.id}`} />
                                                    </PaymentCells>
                                                </tr>
                                            ))}
                                        </Fragment>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                <Dialog
                    open={editing !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setEditing(null);
                        }
                    }}
                >
                    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
                        {editing && (
                            <>
                                <Form key={editing.id} {...FixedExpenseController.update.form(editing.id)} errorBag={`updateFixedExpense-${editing.id}`} disableWhileProcessing className="grid gap-4">
                                    {({ errors, processing }) => (
                                        <>
                                            <DialogHeader>
                                                <DialogTitle>{t('common.editNamed', { name: editing.name })}</DialogTitle>
                                                <DialogDescription>{t('fixed.editDescription')}</DialogDescription>
                                            </DialogHeader>
                                            <input type="hidden" name="expense_type_id" value={editExpenseTypeId} />
                                            <input type="hidden" name="category_id" value={editCategoryId} />
                                            <input type="hidden" name="subcategory_id" value={editSubcategoryId} />
                                            <input type="hidden" name="currency" value={editCurrency} />
                                            <input type="hidden" name="view_month" value={month} />
                                            <input type="hidden" name="view_year" value={year} />
                                            <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                                <Label htmlFor="edit-fixed-expense-name">{t('common.name')}</Label>
                                                <Input id="edit-fixed-expense-name" name="name" required maxLength={255} defaultValue={editing.name} {...fieldErrorProps('edit-fixed-expense-name-error', errors.name)} />
                                                <InputError id="edit-fixed-expense-name-error" message={errors.name} />
                                            </div>
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                                    <Label htmlFor="edit-fixed-expense-type">{t('common.type')}</Label>
                                                    <Select value={editExpenseTypeId} onValueChange={setEditExpenseTypeId}>
                                                        <SelectTrigger id="edit-fixed-expense-type" className="w-full" {...fieldErrorProps('edit-fixed-expense-type-error', errors.expense_type_id)}>
                                                            <SelectValue placeholder={t('common.type')} />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {expenseTypes.map((expenseType) => (
                                                                <SelectItem key={expenseType.id} value={String(expenseType.id)}>
                                                                    {expenseType.acronym} — {expenseType.description}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <InputError id="edit-fixed-expense-type-error" message={errors.expense_type_id} />
                                                </div>
                                                <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                                    <Label htmlFor="edit-fixed-expense-currency">{t('common.currency')}</Label>
                                                    <Select value={editCurrency} onValueChange={setEditCurrency}>
                                                        <SelectTrigger id="edit-fixed-expense-currency" className="w-full" {...fieldErrorProps('edit-fixed-expense-currency-error', errors.currency)}>
                                                            <SelectValue placeholder={t('common.currency')} />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {currencies.map((option) => (
                                                                <SelectItem key={option.value} value={option.value}>
                                                                    {option.label}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <InputError id="edit-fixed-expense-currency-error" message={errors.currency} />
                                                </div>
                                            </div>
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                                    <Label htmlFor="edit-fixed-expense-category">{t('common.category')}</Label>
                                                    <Select value={editCategoryId} onValueChange={setEditCategoryId}>
                                                        <SelectTrigger id="edit-fixed-expense-category" className="w-full" {...fieldErrorProps('edit-fixed-expense-category-error', errors.category_id)}>
                                                            <SelectValue placeholder={t('common.category')} />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {categories.map((category) => (
                                                                <SelectItem key={category.id} value={String(category.id)}>
                                                                    {category.name}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <InputError id="edit-fixed-expense-category-error" message={errors.category_id} />
                                                </div>
                                                <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                                    <Label htmlFor="edit-fixed-expense-subcategory">{t('common.subcategory')}</Label>
                                                    <Select value={editSubcategoryId === '' ? undefined : editSubcategoryId} onValueChange={setEditSubcategoryId} disabled={editSubcategories.length === 0}>
                                                        <SelectTrigger id="edit-fixed-expense-subcategory" className="w-full" {...fieldErrorProps('edit-fixed-expense-subcategory-error', errors.subcategory_id)}>
                                                            <SelectValue placeholder={t('common.subcategory')} />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {editSubcategories.map((subcategory) => (
                                                                <SelectItem key={subcategory.id} value={String(subcategory.id)}>
                                                                    {subcategory.name}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <InputError id="edit-fixed-expense-subcategory-error" message={errors.subcategory_id} />
                                                </div>
                                            </div>
                                            <FixedExpenseAmounts amounts={editing.amounts} endedMonth={editing.endedMonth} endedYear={editing.endedYear} months={months} month={month} year={year} errors={errors} />
                                            <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                <DialogClose asChild>
                                                    <Button type="button" variant="secondary" disabled={processing}>
                                                        {t('common.cancel')}
                                                    </Button>
                                                </DialogClose>
                                                <PendingButton type="submit" pending={processing} pendingLabel={t('common.saving')}>
                                                    <Check data-icon="inline-start" aria-hidden="true" />
                                                    {t('fixed.save')}
                                                </PendingButton>
                                            </DialogFooter>
                                        </>
                                    )}
                                </Form>
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button type="button" variant="destructive-soft" data-test={`delete-fixed-expense-${editing.id}`}>
                                            {t('common.delete')}
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogTitle>{t('common.deleteQuestion', { name: editing.name })}</DialogTitle>
                                        <DialogDescription>{t('fixed.deleteWarning', { name: editing.name })}</DialogDescription>
                                        <Form {...FixedExpenseController.destroy.form(editing.id)} disableWhileProcessing>
                                            {({ processing }) => (
                                                <>
                                                    <input type="hidden" name="view_month" value={month} />
                                                    <input type="hidden" name="view_year" value={year} />
                                                    <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                        <DialogClose asChild>
                                                            <Button type="button" variant="secondary">
                                                                {t('common.cancel')}
                                                            </Button>
                                                        </DialogClose>
                                                        <PendingButton type="submit" variant="destructive" pending={processing} pendingLabel={t('common.deleting')} data-test={`confirm-delete-fixed-expense-${editing.id}`}>
                                                            {t('fixed.delete')}
                                                        </PendingButton>
                                                    </DialogFooter>
                                                </>
                                            )}
                                        </Form>
                                    </DialogContent>
                                </Dialog>
                            </>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

FixedExpensesIndex.layout = {
    breadcrumbs: [
        {
            title: 'nav.fixedExpenses',
            href: index(),
        },
    ],
} satisfies PageLayout;
