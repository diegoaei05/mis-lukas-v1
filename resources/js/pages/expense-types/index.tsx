import { Form, Head } from '@inertiajs/react';
import ExpenseTypeController from '@/actions/App/Http/Controllers/ExpenseTypeController';
import InputError from '@/components/input-error';
import { PendingButton } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { fieldErrorProps } from '@/lib/field-error';
import { index } from '@/routes/expense-types';
import { useTranslation } from '@/hooks/use-translation';
import type { PageLayout } from '@/types';

type ExpenseTypeItem = {
    id: number;
    acronym: string;
    description: string;
};

export default function ExpenseTypesIndex({ expenseTypes }: { expenseTypes: ExpenseTypeItem[] }) {
    const { t } = useTranslation();
    return (
        <>
            <Head title={t('nav.expenseTypes')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <div className="flex flex-col gap-0.5">
                    <h2 className="text-xl font-semibold tracking-tight">{t('nav.expenseTypes')}</h2>
                    <p className="text-sm text-muted-foreground">{t('types.description')}</p>
                </div>

                <Form {...ExpenseTypeController.store.form()} errorBag="createExpenseType" resetOnSuccess disableWhileProcessing className="flex max-w-3xl flex-col gap-4 sm:flex-row sm:items-start">
                    {({ errors, processing }) => (
                        <>
                            <div className="grid gap-2 sm:w-40">
                                <Label htmlFor="expense-type-acronym">{t('types.acronym')}</Label>
                                <Input id="expense-type-acronym" name="acronym" required maxLength={20} placeholder="IO" data-test="expense-type-acronym" {...fieldErrorProps('expense-type-acronym-error', errors.acronym)} />
                                <InputError id="expense-type-acronym-error" message={errors.acronym} />
                            </div>
                            <div className="grid min-w-0 flex-1 gap-2">
                                <Label htmlFor="expense-type-description">{t('common.description')}</Label>
                                <Input id="expense-type-description" name="description" required maxLength={255} placeholder={t('types.placeholder')} data-test="expense-type-description" {...fieldErrorProps('expense-type-description-error', errors.description)} />
                                <InputError id="expense-type-description-error" message={errors.description} />
                            </div>
                            <PendingButton type="submit" pending={processing} pendingLabel={t('common.adding')} className="sm:mt-6" data-test="create-expense-type-button">
                                {t('types.add')}
                            </PendingButton>
                        </>
                    )}
                </Form>

                <div className="max-w-3xl overflow-hidden rounded-(--radius-surface) border border-border bg-card">
                    <table className="w-full text-sm">
                        <caption className="sr-only">{t('types.caption')}</caption>
                        <thead className="border-b border-border bg-muted/40 text-left">
                            <tr>
                                <th className="w-32 px-4 py-3 font-medium">{t('types.acronym')}</th>
                                <th className="px-4 py-3 font-medium">{t('common.description')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {expenseTypes.length === 0 ? (
                                <tr>
                                    <td colSpan={2} className="px-4 py-6 text-muted-foreground">
                                        {t('types.empty')}
                                    </td>
                                </tr>
                            ) : (
                                expenseTypes.map((expenseType) => (
                                    <tr key={expenseType.id} className="border-b border-border last:border-b-0">
                                        <td className="px-4 py-3 font-medium">{expenseType.acronym}</td>
                                        <td className="px-4 py-3">{expenseType.description}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}

ExpenseTypesIndex.layout = {
    breadcrumbs: [
        {
            title: 'nav.expenseTypes',
            href: index(),
        },
    ],
} satisfies PageLayout;
