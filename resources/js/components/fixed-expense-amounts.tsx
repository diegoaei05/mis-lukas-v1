import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { lastMonthOf, latestStart } from '@/lib/amount-periods';
import { fieldErrorProps } from '@/lib/field-error';
import { useTranslation } from '@/hooks/use-translation';

export type FixedExpenseAmount = {
    amount: string | null;
    startedYear: number | null;
    startedMonth: number | null;
};

type MonthOption = {
    value: number;
    label: string;
};

type MonthYear = {
    month: string;
    year: string;
};

type AmountRow = MonthYear & {
    key: number;
    amount: string;
    paused: boolean;
};

const noMonth = 'none';

function monthYear(month: number | null, year: number | null, viewedYear: number): MonthYear {
    return { month: month === null ? noMonth : String(month), year: String(year ?? viewedYear) };
}

function toStart({ month, year }: MonthYear): { month: number | null; year: number | null } {
    return month === noMonth ? { month: null, year: null } : { month: Number(month), year: Number(year) };
}

function MonthYearFields({ id, label, name, value, months, emptyLabel, error, onChange }: { id: string; label: string; name: { month: string; year: string }; value: MonthYear; months: MonthOption[]; emptyLabel?: string; error?: string; onChange: (value: MonthYear) => void }) {
    const { t } = useTranslation();
    const isEmpty = value.month === noMonth;

    return (
        <div className="grid content-start gap-2">
            <Label htmlFor={`${id}-month`}>{label}</Label>
            <input type="hidden" name={name.month} value={isEmpty ? '' : value.month} />
            <input type="hidden" name={name.year} value={isEmpty ? '' : value.year} />
            <div className="flex gap-2">
                <Select value={value.month} onValueChange={(month) => onChange({ ...value, month })}>
                    <SelectTrigger id={`${id}-month`} className="min-w-0 flex-1" {...fieldErrorProps(`${id}-error`, error)}>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {emptyLabel && <SelectItem value={noMonth}>{emptyLabel}</SelectItem>}
                        {months.map((option) => (
                            <SelectItem key={option.value} value={String(option.value)}>
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {!isEmpty && <Input type="number" required min={2000} max={2100} value={value.year} onChange={(event) => onChange({ ...value, year: event.target.value })} aria-label={t('amounts.yearOf', { label })} className="w-20 shrink-0" {...fieldErrorProps(`${id}-error`, error)} />}
            </div>
            <InputError id={`${id}-error`} message={error} />
        </div>
    );
}

/** The amounts of one fixed expense. Each applies from its first month until the next one starts. */
export function FixedExpenseAmounts({ amounts, endedMonth, endedYear, months, month, year, errors }: { amounts: FixedExpenseAmount[]; endedMonth: number | null; endedYear: number | null; months: MonthOption[]; month: number; year: number; errors: Partial<Record<string, string>> }) {
    const { t } = useTranslation();
    const [rows, setRows] = useState<AmountRow[]>(() => amounts.map((amount, position) => ({ key: position, amount: amount.amount ?? '', paused: amount.amount === null, ...monthYear(amount.startedMonth, amount.startedYear, year) })));
    const [end, setEnd] = useState<MonthYear>(() => monthYear(endedMonth, endedYear, year));

    const starts = rows.map(toStart);
    const latest = latestStart(starts);

    function updateRow(key: number, changes: Partial<AmountRow>): void {
        setRows((current) => current.map((row) => (row.key === key ? { ...row, ...changes } : row)));
    }

    function addRow(): void {
        setRows((current) => [...current, { key: Math.max(...current.map((row) => row.key)) + 1, amount: '', paused: false, month: String(month), year: String(year) }]);
    }

    return (
        <fieldset className="grid gap-3">
            <legend className="mb-1 text-sm font-medium">{t('amounts.title')}</legend>
            <p className="text-sm text-muted-foreground">{t('amounts.description')}</p>

            {rows.map((row, position) => {
                const id = `edit-fixed-expense-amount-${row.key}`;
                const amountError = errors[`amounts.${position}.amount`];
                const startError = errors[`amounts.${position}.started_month`] ?? errors[`amounts.${position}.started_year`];
                const lastMonth = lastMonthOf(starts, position);
                const canStartAlways = row.month === noMonth || !rows.some((other) => other.month === noMonth);

                return (
                    <div key={row.key} role="group" aria-label={t('amounts.position', { position: position + 1 })} className="grid gap-3 rounded-(--radius-control) border border-border p-3" data-test={`amount-row-${position}`}>
                        <input type="hidden" name={`amounts[${position}][paused]`} value={row.paused ? '1' : '0'} />
                        <div className="grid gap-2">
                            <Label htmlFor={id}>{t('common.amount')}</Label>
                            <div className="flex items-center gap-3">
                                {row.paused ? (
                                    <Input id={id} value={t('amounts.paused')} disabled readOnly className="min-w-0 flex-1" />
                                ) : (
                                    <Input id={id} name={`amounts[${position}][amount]`} type="text" inputMode="decimal" required placeholder="45.00" value={row.amount} onChange={(event) => updateRow(row.key, { amount: event.target.value })} className="min-w-0 flex-1" {...fieldErrorProps(`${id}-error`, amountError)} />
                                )}
                                <div className="flex items-center gap-2">
                                    <Checkbox id={`${id}-paused`} checked={row.paused} onCheckedChange={(checked) => updateRow(row.key, { paused: checked === true })} />
                                    <Label htmlFor={`${id}-paused`}>{t('amounts.paused')}</Label>
                                </div>
                                {rows.length > 1 && (
                                    <IconButton icon={Trash2} tooltip={t('amounts.remove')} variant="destructive-soft" aria-label={t('amounts.removePosition', { position: position + 1 })} onClick={() => setRows((current) => current.filter((other) => other.key !== row.key))} data-test={`remove-amount-${position}`} />
                                )}
                            </div>
                            <InputError id={`${id}-error`} message={amountError} />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <MonthYearFields
                                id={`${id}-from`}
                                label={t('amounts.from')}
                                name={{ month: `amounts[${position}][started_month]`, year: `amounts[${position}][started_year]` }}
                                value={row}
                                months={months}
                                emptyLabel={canStartAlways ? t('amounts.always') : undefined}
                                error={startError}
                                onChange={(start) => updateRow(row.key, { month: start.month, year: start.year })}
                            />

                            {position === latest ? (
                                <MonthYearFields id="edit-fixed-expense-end" label={t('amounts.to')} name={{ month: 'ended_month', year: 'ended_year' }} value={end} months={months} emptyLabel={t('amounts.present')} error={errors.ended_month ?? errors.ended_year} onChange={setEnd} />
                            ) : (
                                <div className="grid content-start gap-2">
                                    <span className="text-sm leading-none font-medium">{t('amounts.to')}</span>
                                    <p className="flex h-9 items-center text-sm text-muted-foreground" data-test={`amount-to-${position}`}>
                                        {lastMonth === null ? '-' : `${months.find((option) => option.value === lastMonth.month)?.label ?? ''} ${lastMonth.year}`}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}

            <InputError message={errors.amounts} />
            <div>
                <Button type="button" variant="outline" onClick={addRow} data-test="add-amount">
                    <Plus data-icon="inline-start" aria-hidden="true" />
                    {t('amounts.add')}
                </Button>
            </div>
        </fieldset>
    );
}
