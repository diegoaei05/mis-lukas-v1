import { Form, Head, Link, router } from '@inertiajs/react';
import { Check, Plus, Undo2 } from 'lucide-react';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import FixedExpenseController from '@/actions/App/Http/Controllers/FixedExpenseController';
import FixedExpensePaymentController from '@/actions/App/Http/Controllers/FixedExpensePaymentController';
import InputError from '@/components/input-error';
import { MonthChip } from '@/components/month-chip';
import { PaidStatusIcon } from '@/components/paid-status-icon';
import { Button, PendingButton } from '@/components/ui/button';
import { EditIconButton, IconButton } from '@/components/ui/icon-button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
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
    amount: string;
    soles: string | null;
    dollars: string | null;
    paidAmount: string | null;
    active: boolean;
    status: string;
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

const categoryOrder = ['Vivienda', 'Salud', 'Financieros', 'Otros'];

const billOrder: Record<string, string[]> = {
    Vivienda: ['Renta', 'Celular', 'Internet'],
    Salud: ['San Pablo', 'RIMAC'],
    Financieros: ['Transferencia (GF)', 'Transferencia (LD)', 'Seguro Tarjeta Interbank'],
    Otros: ['Primevideo', 'Rappi Pro', 'Cursor', 'Trello', 'Smartfit', 'Pacifico/Carro', 'Jujitsu'],
};

function sheetIndex(order: string[], name: string): number {
    const index = order.indexOf(name);

    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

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

    return [...groups.entries()]
        .sort(([left], [right]) => {
            const leftIndex = sheetIndex(categoryOrder, left);
            const rightIndex = sheetIndex(categoryOrder, right);

            if (leftIndex !== rightIndex) {
                return leftIndex - rightIndex;
            }

            return left.localeCompare(right);
        })
        .map(([category, rows]) => ({
            category,
            color: rows[0]?.categoryColor ?? null,
            expenses: [...rows].sort((left, right) => {
                const order = billOrder[category] ?? [];
                const leftIndex = sheetIndex(order, left.name);
                const rightIndex = sheetIndex(order, right.name);

                if (leftIndex !== rightIndex) {
                    return leftIndex - rightIndex;
                }

                return left.name.localeCompare(right.name);
            }),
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
                        <Form {...FixedExpensePaymentController.store.form(expense.id)} id={formId} errorBag={`payment-${expense.id}`} disableWhileProcessing onStart={() => setProcessing(true)} onFinish={() => setProcessing(false)} className="mx-auto grid w-full max-w-28 gap-2 text-left">
                        {({ errors }) => (
                            <>
                                <input type="hidden" name="month" value={month} />
                                <input type="hidden" name="year" value={year} />
                                <Input name="amount" type="text" inputMode="decimal" required defaultValue={expense.amount} aria-label={`Paid amount for ${expense.name}`} className="w-full text-center" data-test={`pay-fixed-expense-amount-${expense.id}`} {...fieldErrorProps(`pay-fixed-expense-${expense.id}-error`, errors.amount ?? errors.month)} />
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
                                    <IconButton icon={Undo2} tooltip="Clear" type="submit" pending={clearing} aria-label={`Clear payment for ${expense.name}`} data-test={`clear-fixed-expense-${expense.id}`} />
                                </>
                            )}
                        </Form>
                    ) : expense.active ? (
                        <IconButton icon={Check} tooltip="Mark paid" type="submit" form={formId} variant="success" pending={processing} aria-label={`Mark ${expense.name} paid`} data-test={`pay-fixed-expense-${expense.id}`} />
                    ) : (
                        <IconButton icon={Check} tooltip="Ended" variant="secondary" disabled aria-label={`${expense.name} has ended`} data-test={`pay-fixed-expense-ended-${expense.id}`} />
                    )}
                    {children}
                </div>
            </td>
        </>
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

export default function FixedExpensesIndex({ fixedExpenses, expenseTypes, categories, month, year, years, months, currencies }: { fixedExpenses: FixedExpenseRow[]; expenseTypes: ExpenseTypeOption[]; categories: CategoryOption[]; month: number; year: number; years: number[]; months: MonthOption[]; currencies: CurrencyOption[] }) {
    const [expenseTypeId, setExpenseTypeId] = useState(expenseTypes[0] ? String(expenseTypes[0].id) : '');
    const [categoryId, setCategoryId] = useState(categories[0] ? String(categories[0].id) : '');
    const [subcategoryId, setSubcategoryId] = useState(categories[0]?.subcategories[0] ? String(categories[0].subcategories[0].id) : '');
    const [currency, setCurrency] = useState(currencies[0]?.value ?? 'pen');
    const [editing, setEditing] = useState<FixedExpenseRow | null>(null);
    const [editExpenseTypeId, setEditExpenseTypeId] = useState('');
    const [editCategoryId, setEditCategoryId] = useState('');
    const [editSubcategoryId, setEditSubcategoryId] = useState('');
    const [editCurrency, setEditCurrency] = useState('pen');
    const [endMonth, setEndMonth] = useState(String(month));
    const [endYear, setEndYear] = useState(String(year));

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
        setEndMonth(String(expense.endedMonth ?? month));
        setEndYear(String(expense.endedYear ?? year));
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
            <Head title="Fixed expenses" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex w-full flex-col gap-0.5 sm:w-1/2">
                        <h2 className="text-xl font-semibold tracking-tight">Fixed expenses</h2>
                        <p className="text-sm text-muted-foreground">Describe an expense once, then mark it paid for the month you are looking at.</p>
                    </div>

                    <YearSwitcher year={year} years={years} hrefForYear={(option) => index({ query: { month, year: option } })} />
                </div>

                <section className="rounded-(--radius-surface) border border-border bg-card" aria-labelledby="new-fixed-expense-heading">
                    <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                        <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
                            <Plus className="size-4" />
                        </span>
                        <h3 id="new-fixed-expense-heading" className="text-sm font-semibold">
                            New fixed expense
                        </h3>
                        <span className="text-xs text-muted-foreground">· applies to every month</span>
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
                                            <Label htmlFor="fixed-expense-name">Name</Label>
                                            <Input id="fixed-expense-name" name="name" required maxLength={255} placeholder="Netflix" data-test="fixed-expense-name" {...fieldErrorProps('fixed-expense-name-error', errors.name)} />
                                            <InputError id="fixed-expense-name-error" message={errors.name} />
                                        </div>

                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2 xl:col-span-2">
                                            <Label htmlFor="fixed-expense-amount">Usual amount</Label>
                                            <Input id="fixed-expense-amount" name="amount" type="text" inputMode="decimal" required placeholder="45.00" data-test="fixed-expense-amount" {...fieldErrorProps('fixed-expense-amount-error', errors.amount)} />
                                            <InputError id="fixed-expense-amount-error" message={errors.amount} />
                                        </div>

                                        <div className="flex items-start sm:pt-5.5">
                                            <PendingButton type="submit" pending={processing} pendingLabel="Adding…" data-test="create-fixed-expense-button">
                                                Add expense
                                            </PendingButton>
                                        </div>

                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2 sm:col-start-1 xl:col-start-auto">
                                            <Label htmlFor="fixed-expense-type">Type</Label>
                                            <Select value={expenseTypeId} onValueChange={setExpenseTypeId}>
                                                <SelectTrigger id="fixed-expense-type" className="w-full" {...fieldErrorProps('fixed-expense-type-error', errors.expense_type_id)}>
                                                    <SelectValue placeholder="Type" />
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
                                            <Label htmlFor="fixed-expense-currency">Currency</Label>
                                            <Select value={currency} onValueChange={setCurrency}>
                                                <SelectTrigger id="fixed-expense-currency" className="w-full" {...fieldErrorProps('fixed-expense-currency-error', errors.currency)}>
                                                    <SelectValue placeholder="Currency" />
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
                                            <Label htmlFor="fixed-expense-category">Category</Label>
                                            <Select value={categoryId} onValueChange={setCategoryId}>
                                                <SelectTrigger id="fixed-expense-category" className="w-full" {...fieldErrorProps('fixed-expense-category-error', errors.category_id)}>
                                                    <SelectValue placeholder="Category" />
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
                                            <Label htmlFor="fixed-expense-subcategory">Subcategory</Label>
                                            <Select value={subcategoryId === '' ? undefined : subcategoryId} onValueChange={setSubcategoryId} disabled={subcategories.length === 0}>
                                                <SelectTrigger id="fixed-expense-subcategory" className="w-full" {...fieldErrorProps('fixed-expense-subcategory-error', errors.subcategory_id)}>
                                                    <SelectValue placeholder="Subcategory" />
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
                                    </>
                                )}
                            </Form>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                {expenseTypes.length === 0 && (
                                    <>
                                        <Link href={expenseTypesIndex()} className="font-medium text-foreground underline-offset-4 hover:underline">
                                            Create an expense type
                                        </Link>{' '}
                                    </>
                                )}
                                {expenseTypes.length === 0 && categories.length === 0 && 'and '}
                                {categories.length === 0 && (
                                    <>
                                        <Link href={categoriesIndex()} className="font-medium text-foreground underline-offset-4 hover:underline">
                                            create a category
                                        </Link>{' '}
                                    </>
                                )}
                                before recording a fixed expense.
                            </p>
                        )}
                    </div>
                </section>

                <section className="rounded-(--radius-surface) border border-border bg-card" aria-labelledby="fixed-expense-list-heading">
                    <div className="flex flex-col gap-3 border-b border-border px-4 py-3">
                        <h3 id="fixed-expense-list-heading" className="text-sm font-semibold">
                            {periodLabel} {year} <span className="font-normal text-muted-foreground">· {fixedExpenses.length} {fixedExpenses.length === 1 ? 'expense' : 'expenses'}</span>
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Month">
                            <span className="mr-1 text-xs text-muted-foreground">Month</span>
                            {months.map((option) => (
                                <MonthChip key={option.value} active={option.value === month} onClick={() => showPeriod(String(option.value), String(year))}>
                                    {option.short}
                                </MonthChip>
                            ))}
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[60rem] table-fixed text-sm">
                            <caption className="sr-only">
                                Fixed expenses for {periodLabel} {year}
                            </caption>
                            <colgroup>
                                <col className="w-[15%]" />
                                <col className="w-[7%]" />
                                <col className="w-[17%]" />
                                <col className="w-[13%]" />
                                <col className="w-[10%]" />
                                <col className="w-[10%]" />
                                <col className="w-[15%]" />
                                <col className="w-[13%]" />
                            </colgroup>
                            <thead className="border-b border-border bg-muted/40 text-left">
                                <tr>
                                    <th className="px-4 py-3 font-medium">Name</th>
                                    <th className="px-4 py-3 font-medium">Tipo</th>
                                    <th className="px-4 py-3 font-medium">Subcategoría</th>
                                    <th className="px-4 py-3 font-medium">Status</th>
                                    <th className="px-4 py-3 text-center font-medium">Soles</th>
                                    <th className="px-4 py-3 text-center font-medium">Dólares</th>
                                    <th className="px-4 py-3 text-center font-medium">Paid</th>
                                    <th className="px-4 py-3 font-medium">
                                        <span className="sr-only">Payment</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {billGroups.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-6 text-muted-foreground">
                                            No fixed expenses apply to this month.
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
                                            {group.expenses.map((expense) => (
                                                <tr key={expense.id} className="border-b border-border last:border-b-0">
                                                    <td className="px-4 py-3 font-medium">{expense.name}</td>
                                                    <td className="px-4 py-3">{expense.type}</td>
                                                    <td className="px-4 py-3">{expense.subcategory}</td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <span className="inline-flex items-center gap-2">
                                                            <span className={cn('size-3 shrink-0 rounded-full', expense.endedYear === null ? 'bg-success' : 'bg-muted-foreground')} aria-hidden />
                                                            {expense.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center tabular-nums">{!expense.active && expense.soles !== null ? '-' : expense.soles}</td>
                                                    <td className="px-4 py-3 text-center tabular-nums">{!expense.active && expense.dollars !== null ? '-' : expense.dollars}</td>
                                                    <PaymentCells expense={expense} month={month} year={year}>
                                                            <EditIconButton onClick={() => openEditor(expense)} aria-label={`Edit ${expense.name}`} data-test={`edit-fixed-expense-${expense.id}`} />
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
                    <DialogContent>
                        {editing && (
                            <>
                            <Form key={editing.id} {...FixedExpenseController.update.form(editing.id)} errorBag={`updateFixedExpense-${editing.id}`} disableWhileProcessing>
                                {({ errors, processing }) => (
                                    <>
                                        <DialogTitle>Edit {editing.name}</DialogTitle>
                                        <DialogDescription>Change the expense. A month already marked paid keeps its own amount.</DialogDescription>
                                        <input type="hidden" name="expense_type_id" value={editExpenseTypeId} />
                                        <input type="hidden" name="category_id" value={editCategoryId} />
                                        <input type="hidden" name="subcategory_id" value={editSubcategoryId} />
                                        <input type="hidden" name="currency" value={editCurrency} />
                                        <input type="hidden" name="view_month" value={month} />
                                        <input type="hidden" name="view_year" value={year} />
                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                            <Label htmlFor="edit-fixed-expense-name">Name</Label>
                                            <Input id="edit-fixed-expense-name" name="name" required maxLength={255} defaultValue={editing.name} {...fieldErrorProps('edit-fixed-expense-name-error', errors.name)} />
                                            <InputError id="edit-fixed-expense-name-error" message={errors.name} />
                                        </div>
                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                            <Label htmlFor="edit-fixed-expense-type">Type</Label>
                                            <Select value={editExpenseTypeId} onValueChange={setEditExpenseTypeId}>
                                                <SelectTrigger id="edit-fixed-expense-type" className="w-full" {...fieldErrorProps('edit-fixed-expense-type-error', errors.expense_type_id)}>
                                                    <SelectValue placeholder="Type" />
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
                                            <Label htmlFor="edit-fixed-expense-currency">Currency</Label>
                                            <Select value={editCurrency} onValueChange={setEditCurrency}>
                                                <SelectTrigger id="edit-fixed-expense-currency" className="w-full" {...fieldErrorProps('edit-fixed-expense-currency-error', errors.currency)}>
                                                    <SelectValue placeholder="Currency" />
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
                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                            <Label htmlFor="edit-fixed-expense-category">Category</Label>
                                            <Select value={editCategoryId} onValueChange={setEditCategoryId}>
                                                <SelectTrigger id="edit-fixed-expense-category" className="w-full" {...fieldErrorProps('edit-fixed-expense-category-error', errors.category_id)}>
                                                    <SelectValue placeholder="Category" />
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
                                            <Label htmlFor="edit-fixed-expense-subcategory">Subcategory</Label>
                                            <Select value={editSubcategoryId === '' ? undefined : editSubcategoryId} onValueChange={setEditSubcategoryId} disabled={editSubcategories.length === 0}>
                                                <SelectTrigger id="edit-fixed-expense-subcategory" className="w-full" {...fieldErrorProps('edit-fixed-expense-subcategory-error', errors.subcategory_id)}>
                                                    <SelectValue placeholder="Subcategory" />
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
                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                            <Label htmlFor="edit-fixed-expense-amount">Usual amount</Label>
                                            <Input id="edit-fixed-expense-amount" name="amount" type="text" inputMode="decimal" required defaultValue={editing.amount} {...fieldErrorProps('edit-fixed-expense-amount-error', errors.amount)} />
                                            <InputError id="edit-fixed-expense-amount-error" message={errors.amount} />
                                        </div>
                                        <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                            <DialogClose asChild>
                                                <Button type="button" variant="secondary" disabled={processing}>
                                                    Cancel
                                                </Button>
                                            </DialogClose>
                                            <PendingButton type="submit" pending={processing} pendingLabel="Saving…">
                                                <Check data-icon="inline-start" aria-hidden="true" />
                                                Save expense
                                            </PendingButton>
                                        </DialogFooter>
                                    </>
                                )}
                            </Form>
                            <Form {...FixedExpenseController.end.form(editing.id)} errorBag={`endFixedExpense-${editing.id}`} disableWhileProcessing className="grid gap-3 border-t border-border pt-4">
                                {({ errors, processing }) => (
                                    <>
                                        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                                            <Label htmlFor="end-fixed-expense-month">Last month</Label>
                                            <p className="text-sm text-muted-foreground">The expense applies through this month. Later months show a dash, unless that month was already paid.</p>
                                            <Select value={endMonth} onValueChange={setEndMonth}>
                                                <SelectTrigger id="end-fixed-expense-month" {...fieldErrorProps('end-fixed-expense-year-error', errors.month)} className="w-full">
                                                    <SelectValue placeholder="Month" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {months.map((option) => (
                                                        <SelectItem key={option.value} value={String(option.value)}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <Input id="end-fixed-expense-year" name="year" type="number" required min={2000} max={2100} value={endYear} onChange={(event) => setEndYear(event.target.value)} {...fieldErrorProps('end-fixed-expense-year-error', errors.year)} />
                                            <input type="hidden" name="month" value={endMonth} />
                                            <InputError id="end-fixed-expense-year-error" message={errors.month ?? errors.year} />
                                        </div>
                                        <PendingButton type="submit" variant="secondary" pending={processing} pendingLabel="Ending…" data-test={`end-fixed-expense-${editing.id}`}>
                                            End expense
                                        </PendingButton>
                                    </>
                                )}
                            </Form>
                            {editing.endedYear !== null && (
                                <Form {...FixedExpenseController.resume.form(editing.id)} disableWhileProcessing>
                                    {({ processing }) => (
                                        <>
                                            <input type="hidden" name="view_month" value={month} />
                                            <input type="hidden" name="view_year" value={year} />
                                            <PendingButton type="submit" variant="secondary" pending={processing} pendingLabel="Resuming…" data-test={`resume-fixed-expense-${editing.id}`}>
                                                Resume expense
                                            </PendingButton>
                                        </>
                                    )}
                                </Form>
                            )}
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button type="button" variant="destructive-soft" data-test={`delete-fixed-expense-${editing.id}`}>
                                        Delete
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogTitle>Delete {editing.name}?</DialogTitle>
                                    <DialogDescription>This removes {editing.name} and every month already marked paid. You cannot undo this.</DialogDescription>
                                    <Form {...FixedExpenseController.destroy.form(editing.id)} disableWhileProcessing>
                                        {({ processing }) => (
                                            <>
                                                <input type="hidden" name="view_month" value={month} />
                                                <input type="hidden" name="view_year" value={year} />
                                                <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                    <DialogClose asChild>
                                                        <Button type="button" variant="secondary">
                                                            Cancel
                                                        </Button>
                                                    </DialogClose>
                                                    <PendingButton type="submit" variant="destructive" pending={processing} pendingLabel="Deleting…" data-test={`confirm-delete-fixed-expense-${editing.id}`}>
                                                        Delete fixed expense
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
            title: 'Fixed expenses',
            href: index(),
        },
    ],
};
