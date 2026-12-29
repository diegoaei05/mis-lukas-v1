import { router, useHttp } from '@inertiajs/react';
import { Upload } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import ExpenseImportController from '@/actions/App/Http/Controllers/ExpenseImportController';
import ExpenseImportPreviewController from '@/actions/App/Http/Controllers/ExpenseImportPreviewController';
import InputError from '@/components/input-error';
import { Button, PendingButton } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { fieldErrorProps } from '@/lib/field-error';
import { useTranslation } from '@/hooks/use-translation';

type ImportPreview = {
    total: number;
    new: number;
    saved: number;
    soles: string;
    dollars: string;
    newTypes: string[];
    newCategories: string[];
    newSubcategories: string[];
    problems: { line: number; message: string }[];
    problemCount: number;
};

type ImportForm = {
    file: File | null;
    year: string;
};

function SummaryItem({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex items-baseline justify-between gap-4 px-3 py-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium tabular-nums">{children}</dd>
        </div>
    );
}

function NewNames({ label, names }: { label: string; names: string[] }) {
    return names.length === 0 ? null : (
        <p>
            <span className="font-medium">{label}</span> {names.join(', ')}
        </p>
    );
}

function PreviewDetails({ preview }: { preview: ImportPreview }) {
    const { t } = useTranslation();
    if (preview.problemCount > 0) {
        return (
            <div className="grid gap-2 text-sm" role="alert" data-test="import-problems">
                <p className="font-medium text-destructive-soft-foreground">{t(preview.problemCount === 1 ? 'import.problems.one' : 'import.problems.other', { count: preview.problemCount })}</p>
                <ul className="max-h-48 overflow-y-auto rounded-(--radius-control) border border-border">
                    {preview.problems.map((problem) => (
                        <li key={problem.line} className="flex gap-3 border-b border-border px-3 py-2 last:border-b-0">
                            <span className="shrink-0 text-muted-foreground tabular-nums">{t('import.line', { line: problem.line })}</span>
                            <span className="min-w-0 break-words">{problem.message}</span>
                        </li>
                    ))}
                </ul>
                {preview.problemCount > preview.problems.length && <p className="text-muted-foreground">{t('import.showingFirst', { count: preview.problems.length })}</p>}
                <p className="text-muted-foreground">{t('import.fix')}</p>
            </div>
        );
    }

    const hasNewNames = preview.newTypes.length + preview.newCategories.length + preview.newSubcategories.length > 0;

    return (
        <div className="grid gap-4 text-sm" role="status" data-test="import-preview">
            <dl className="divide-y divide-border rounded-(--radius-control) border border-border">
                <SummaryItem label={t('import.rows')}>{preview.total}</SummaryItem>
                <SummaryItem label={t('import.already')}>{preview.saved}</SummaryItem>
                <SummaryItem label={t('import.newExpenses')}>{preview.new}</SummaryItem>
                <SummaryItem label={t('import.totalSoles')}>{preview.soles}</SummaryItem>
                <SummaryItem label={t('import.totalDollars')}>{preview.dollars}</SummaryItem>
            </dl>
            {hasNewNames && (
                <div className="grid max-h-48 gap-1 overflow-y-auto rounded-(--radius-control) border border-border p-3">
                    <p className="text-muted-foreground">{t('import.newNames')}</p>
                    <NewNames label={t('import.newTypes')} names={preview.newTypes} />
                    <NewNames label={t('import.newCategories')} names={preview.newCategories} />
                    <NewNames label={t('import.newSubcategories')} names={preview.newSubcategories} />
                </div>
            )}
        </div>
    );
}

function ImportExpensesForm({ year, onImported }: { year: number; onImported: () => void }) {
    const { t } = useTranslation();
    const [form, setForm] = useState<ImportForm>({ file: null, year: String(year) });
    const [preview, setPreview] = useState<ImportPreview | null>(null);
    const [failure, setFailure] = useState(false);
    const [importErrors, setImportErrors] = useState<Record<string, string>>({});
    const [importing, setImporting] = useState(false);
    const checking = useHttp<ImportForm, ImportPreview>({ file: null, year: String(year) });

    const fileError = importErrors.file ?? checking.errors.file ?? (failure ? t('import.failed') : undefined);
    const yearError = importErrors.year ?? checking.errors.year;
    const canImport = preview !== null && preview.problemCount === 0 && preview.new > 0 && !checking.processing;

    function check(next: ImportForm): void {
        setForm(next);
        setPreview(null);
        setFailure(false);
        setImportErrors({});
        checking.cancel();
        checking.clearErrors();

        if (next.file === null || next.year.length !== 4) {
            return;
        }

        checking.transform(() => next);
        checking
            .post(ExpenseImportPreviewController.store.url(), {
                onSuccess: (response) => setPreview(response),
                onHttpException: () => setFailure(true),
                onNetworkError: () => setFailure(true),
            })
            .catch(() => undefined);
    }

    /** Keep a copy, so that editing the file after choosing it cannot change what is imported. */
    async function chooseFile(file: File | undefined): Promise<void> {
        if (file === undefined) {
            return;
        }

        check({ ...form, file: new File([await file.arrayBuffer()], file.name, { type: file.type }) });
    }

    function importFile(): void {
        router.post(ExpenseImportController.store.url(), form, {
            preserveScroll: true,
            onStart: () => setImporting(true),
            onError: (errors) => setImportErrors(errors),
            onSuccess: onImported,
            onFinish: () => setImporting(false),
        });
    }

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
                <div className="grid content-start gap-2">
                    <Label htmlFor="import-expenses-file">{t('import.file')}</Label>
                    <Input
                        id="import-expenses-file"
                        type="file"
                        accept=".csv,text/csv"
                        disabled={importing}
                        onClick={(event) => {
                            event.currentTarget.value = '';
                        }}
                        onChange={(event) => void chooseFile(event.target.files?.[0])}
                        data-test="import-expenses-file"
                        {...fieldErrorProps('import-expenses-file-error', fileError)}
                    />
                </div>
                <div className="grid content-start gap-2">
                    <Label htmlFor="import-expenses-year">{t('common.year')}</Label>
                    <Input id="import-expenses-year" type="number" min={2000} max={2100} required disabled={importing} value={form.year} onChange={(event) => check({ ...form, year: event.target.value })} data-test="import-expenses-year" {...fieldErrorProps('import-expenses-year-error', yearError)} />
                </div>
                <InputError id="import-expenses-file-error" message={fileError} className="sm:col-span-2" />
                <InputError id="import-expenses-year-error" message={yearError} className="sm:col-span-2" />
            </div>

            {checking.processing && (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Spinner aria-hidden="true" className="motion-reduce:animate-none" />
                    {t('import.checking', { file: form.file?.name ?? '' })}
                </p>
            )}
            {preview && <PreviewDetails preview={preview} />}

            <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <DialogClose asChild>
                    <Button type="button" variant="secondary" disabled={importing}>
                        {t('common.cancel')}
                    </Button>
                </DialogClose>
                <PendingButton type="button" pending={importing} pendingLabel={t('import.pending')} disabled={!canImport} onClick={importFile} data-test="confirm-import-expenses">
                    {preview === null || preview.problemCount > 0 ? t('import.confirm') : preview.new === 0 ? t('import.nothingNew') : t(preview.new === 1 ? 'import.confirmCount.one' : 'import.confirmCount.other', { count: preview.new })}
                </PendingButton>
            </DialogFooter>
        </>
    );
}

export function ImportExpensesDialog({ year }: { year: number }) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button type="button" variant="outline" data-test="import-expenses">
                    <Upload data-icon="inline-start" aria-hidden="true" />
                    {t('import.open')}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{t('import.title')}</DialogTitle>
                    <DialogDescription>{t('import.description')}</DialogDescription>
                </DialogHeader>
                <ImportExpensesForm year={year} onImported={() => setOpen(false)} />
            </DialogContent>
        </Dialog>
    );
}
