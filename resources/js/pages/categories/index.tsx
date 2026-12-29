import { Form, Head } from '@inertiajs/react';
import { Check, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import CategoryController from '@/actions/App/Http/Controllers/CategoryController';
import CategoryPositionController from '@/actions/App/Http/Controllers/CategoryPositionController';
import SubcategoryController from '@/actions/App/Http/Controllers/SubcategoryController';
import SubcategoryPositionController from '@/actions/App/Http/Controllers/SubcategoryPositionController';
import InputError from '@/components/input-error';
import { MoveButtons } from '@/components/move-buttons';
import { Button, PendingButton } from '@/components/ui/button';
import { EditIconButton, IconButton } from '@/components/ui/icon-button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { categoryFillClass } from '@/lib/category-colors';
import { fieldErrorProps } from '@/lib/field-error';
import { cn } from '@/lib/utils';
import { index } from '@/routes/categories';
import { useTranslation } from '@/hooks/use-translation';
import type { PageLayout } from '@/types';

type SubcategoryItem = {
    id: number;
    name: string;
    color: string | null;
};

type CategoryItem = {
    id: number;
    name: string;
    color: string | null;
    subcategories: SubcategoryItem[];
};

type ColorOption = {
    value: string;
    label: string;
};

function ColorSelect({ id, colors, value, onValueChange, testPrefix, error }: { id: string; colors: ColorOption[]; value: string; onValueChange: (value: string) => void; testPrefix: string; error?: string }) {
    const { t } = useTranslation();
    return (
        <div className="grid w-full gap-2 sm:w-44">
            <Label htmlFor={id}>{t('categories.color')}</Label>
            <Select value={value === '' ? undefined : value} onValueChange={onValueChange}>
                <SelectTrigger id={id} className="w-full" data-test={`${testPrefix}-color`} {...fieldErrorProps(`${id}-error`, error)}>
                    <SelectValue placeholder={t('categories.color')} />
                </SelectTrigger>
                <SelectContent>
                    {colors.map((color) => (
                        <SelectItem key={color.value} value={color.value}>
                            <span className="flex items-center gap-2">
                                <span className={cn('size-3 shrink-0 rounded-full', categoryFillClass(color.value))} />
                                {color.label}
                            </span>
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <input type="hidden" name="color" value={value} required data-test={`${testPrefix}-color-value`} />
            <InputError id={`${id}-error`} message={error} />
        </div>
    );
}

function NewCategoryForm({ colors }: { colors: ColorOption[] }) {
    const [color, setColor] = useState('');

    return (
        <Form {...CategoryController.store.form()} errorBag="createCategory" resetOnSuccess disableWhileProcessing className="flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-start">
            {({ errors, processing, wasSuccessful }) => <NewCategoryFields colors={colors} color={color} onColorChange={setColor} errors={errors} processing={processing} wasSuccessful={wasSuccessful} />}
        </Form>
    );
}

function NewCategoryFields({ colors, color, onColorChange, errors, processing, wasSuccessful }: { colors: ColorOption[]; color: string; onColorChange: (value: string) => void; errors: Record<string, string>; processing: boolean; wasSuccessful: boolean }) {
    const { t } = useTranslation();
    useEffect(() => {
        if (wasSuccessful) {
            onColorChange('');
        }
    }, [wasSuccessful, onColorChange]);

    return (
        <>
            <div className="grid min-w-0 flex-1 gap-2">
                <Label htmlFor="category-name">{t('categories.new')}</Label>
                <Input id="category-name" name="name" required placeholder={t('categories.new')} data-test="category-name" {...fieldErrorProps('category-name-error', errors.name)} />
                <InputError id="category-name-error" message={errors.name} />
            </div>
            <ColorSelect id="category-color" colors={colors} value={color} onValueChange={onColorChange} testPrefix="category" error={errors.color} />
            <PendingButton type="submit" pending={processing} pendingLabel={t('common.adding')} className="sm:mt-6" data-test="create-category-button">
                {t('categories.add')}
            </PendingButton>
        </>
    );
}

function SubcategoryNameForm({ subcategoryId, categoryId, name, color, colors, onSaved }: { subcategoryId: number; categoryId: number; name: string; color: string; colors: ColorOption[]; onSaved: () => void }) {
    const [selectedColor, setSelectedColor] = useState(color);

    return (
        <Form {...SubcategoryController.update.form({ category: categoryId, subcategory: subcategoryId })} errorBag={`updateSubcategory-${subcategoryId}`} disableWhileProcessing className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start">
            {({ errors, processing, wasSuccessful }) => <SubcategoryNameFields subcategoryId={subcategoryId} name={name} colors={colors} color={selectedColor} onColorChange={setSelectedColor} errors={errors} processing={processing} wasSuccessful={wasSuccessful} onSaved={onSaved} />}
        </Form>
    );
}

function SubcategoryNameFields({
    subcategoryId,
    name,
    colors,
    color,
    onColorChange,
    errors,
    processing,
    wasSuccessful,
    onSaved,
}: {
    subcategoryId: number;
    name: string;
    colors: ColorOption[];
    color: string;
    onColorChange: (value: string) => void;
    errors: Record<string, string>;
    processing: boolean;
    wasSuccessful: boolean;
    onSaved: () => void;
}) {
    const { t } = useTranslation();
    useEffect(() => {
        if (wasSuccessful) {
            onSaved();
        }
    }, [wasSuccessful, onSaved]);

    return (
        <>
            <div className="grid min-w-0 flex-1 gap-2">
                <Label htmlFor={`update-subcategory-name-${subcategoryId}`}>{t('common.subcategory')}</Label>
                <Input id={`update-subcategory-name-${subcategoryId}`} name="name" required defaultValue={name} data-test={`update-subcategory-name-${subcategoryId}`} {...fieldErrorProps(`update-subcategory-name-${subcategoryId}-error`, errors.name)} />
                <InputError id={`update-subcategory-name-${subcategoryId}-error`} message={errors.name} />
            </div>
            <ColorSelect id={`update-subcategory-color-${subcategoryId}`} colors={colors} value={color} onValueChange={onColorChange} testPrefix={`update-subcategory-${subcategoryId}`} error={errors.color} />
            <IconButton icon={Check} tooltip={t('common.save')} type="submit" variant="default" size="icon-sm" pending={processing} className="sm:mt-6" aria-label={t('common.saveNamed', { name })} data-test={`update-subcategory-button-${subcategoryId}`} />
        </>
    );
}

function NewSubcategoryForm({ categoryId, categoryName, colors }: { categoryId: number; categoryName: string; colors: ColorOption[] }) {
    const [color, setColor] = useState('');

    return (
        <Form {...SubcategoryController.store.form(categoryId)} errorBag={`subcategory-${categoryId}`} resetOnSuccess disableWhileProcessing className="flex flex-col gap-2 border-t border-border bg-muted/30 p-3 sm:flex-row sm:items-start">
            {({ errors, processing, wasSuccessful }) => <NewSubcategoryFields categoryId={categoryId} categoryName={categoryName} colors={colors} color={color} onColorChange={setColor} errors={errors} processing={processing} wasSuccessful={wasSuccessful} />}
        </Form>
    );
}

function NewSubcategoryFields({
    categoryId,
    categoryName,
    colors,
    color,
    onColorChange,
    errors,
    processing,
    wasSuccessful,
}: {
    categoryId: number;
    categoryName: string;
    colors: ColorOption[];
    color: string;
    onColorChange: (value: string) => void;
    errors: Record<string, string>;
    processing: boolean;
    wasSuccessful: boolean;
}) {
    const { t } = useTranslation();
    useEffect(() => {
        if (wasSuccessful) {
            onColorChange('');
        }
    }, [wasSuccessful, onColorChange]);

    return (
        <>
            <div className="grid min-w-0 flex-1 gap-2">
                <Label htmlFor={`subcategory-name-${categoryId}`}>{t('common.subcategory')}</Label>
                <Input id={`subcategory-name-${categoryId}`} name="name" required placeholder={t('categories.subcategory.addTo', { name: categoryName })} data-test={`subcategory-name-${categoryId}`} {...fieldErrorProps(`subcategory-name-${categoryId}-error`, errors.name)} />
                <InputError id={`subcategory-name-${categoryId}-error`} message={errors.name} />
            </div>
            <ColorSelect id={`subcategory-color-${categoryId}`} colors={colors} value={color} onValueChange={onColorChange} testPrefix={`subcategory-${categoryId}`} error={errors.color} />
            <PendingButton type="submit" variant="outline" pending={processing} pendingLabel={t('common.adding')} className="sm:mt-6" data-test={`create-subcategory-button-${categoryId}`}>
                {t('common.add')}
            </PendingButton>
        </>
    );
}

function UpdateCategoryForm({ category, colors, onSaved }: { category: CategoryItem; colors: ColorOption[]; onSaved: () => void }) {
    const [color, setColor] = useState(category.color ?? '');

    return (
        <Form {...CategoryController.update.form(category.id)} errorBag={`updateCategory-${category.id}`} disableWhileProcessing className="flex flex-col gap-2 border-b border-border p-4 sm:flex-row sm:items-start">
            {({ errors, processing, wasSuccessful }) => <UpdateCategoryFields category={category} colors={colors} color={color} onColorChange={setColor} errors={errors} processing={processing} wasSuccessful={wasSuccessful} onSaved={onSaved} />}
        </Form>
    );
}

function UpdateCategoryFields({
    category,
    colors,
    color,
    onColorChange,
    errors,
    processing,
    wasSuccessful,
    onSaved,
}: {
    category: CategoryItem;
    colors: ColorOption[];
    color: string;
    onColorChange: (value: string) => void;
    errors: Record<string, string>;
    processing: boolean;
    wasSuccessful: boolean;
    onSaved: () => void;
}) {
    const { t } = useTranslation();
    useEffect(() => {
        if (wasSuccessful) {
            onSaved();
        }
    }, [wasSuccessful, onSaved]);

    return (
        <>
            <div className="grid min-w-0 flex-1 gap-2">
                <Label htmlFor={`update-category-name-${category.id}`}>{t('categories.name')}</Label>
                <Input id={`update-category-name-${category.id}`} name="name" required defaultValue={category.name} data-test={`update-category-name-${category.id}`} {...fieldErrorProps(`update-category-name-${category.id}-error`, errors.name)} />
                <InputError id={`update-category-name-${category.id}-error`} message={errors.name} />
            </div>
            <ColorSelect id={`update-category-color-${category.id}`} colors={colors} value={color} onValueChange={onColorChange} testPrefix={`update-category-${category.id}`} error={errors.color} />
            <PendingButton type="submit" pending={processing} pendingLabel={t('common.saving')} className="sm:mt-6" data-test={`update-category-button-${category.id}`}>
                {t('categories.save')}
            </PendingButton>
        </>
    );
}

function SubcategoryActions({ subcategory, categoryId, categoryName, editing, onEdit }: { subcategory: SubcategoryItem; categoryId: number; categoryName: string; editing: boolean; onEdit: () => void }) {
    const { t } = useTranslation();
    return (
        <>
            {editing ? null : <EditIconButton type="button" size="icon-sm" aria-label={t('common.editNamed', { name: subcategory.name })} onClick={onEdit} data-test={`edit-subcategory-${subcategory.id}`} />}
            <Dialog>
                <DialogTrigger asChild>
                    <IconButton icon={Trash2} tooltip={t('common.delete')} type="button" variant="destructive-soft" size="icon-sm" aria-label={t('common.deleteNamed', { name: subcategory.name })} data-test={`delete-subcategory-${subcategory.id}`} />
                </DialogTrigger>
                <DialogContent>
                    <DialogTitle>{t('common.deleteQuestion', { name: subcategory.name })}</DialogTitle>
                    <DialogDescription>{t('categories.subcategory.deleteWarning', { name: subcategory.name, category: categoryName })}</DialogDescription>
                    <Form
                        {...SubcategoryController.destroy.form({
                            category: categoryId,
                            subcategory: subcategory.id,
                        })}
                        disableWhileProcessing
                    >
                        {({ processing }) => (
                            <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">
                                        {t('common.cancel')}
                                    </Button>
                                </DialogClose>
                                <PendingButton type="submit" variant="destructive" pending={processing} pendingLabel={t('common.deleting')} data-test={`confirm-delete-subcategory-${subcategory.id}`}>
                                    {t('categories.subcategory.delete')}
                                </PendingButton>
                            </DialogFooter>
                        )}
                    </Form>
                </DialogContent>
            </Dialog>
        </>
    );
}

export default function CategoriesIndex({ categories, selectedCategoryId, colors }: { categories: CategoryItem[]; selectedCategoryId: number | null; colors: ColorOption[] }) {
    const { t } = useTranslation();
    const [selectedId, setSelectedId] = useState<number | null>(selectedCategoryId ?? categories[0]?.id ?? null);
    const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
    const [editingSubcategoryId, setEditingSubcategoryId] = useState<number | null>(null);
    const closeEditor = useCallback(() => {
        setEditingCategoryId(null);
    }, []);
    const closeSubcategoryEditor = useCallback(() => {
        setEditingSubcategoryId(null);
    }, []);

    useEffect(() => {
        if (selectedCategoryId !== null && categories.some((category) => category.id === selectedCategoryId)) {
            setSelectedId(selectedCategoryId);

            return;
        }

        setSelectedId((current) => {
            if (current !== null && categories.some((category) => category.id === current)) {
                return current;
            }

            return categories[0]?.id ?? null;
        });
    }, [categories, selectedCategoryId]);

    const selectedCategory = categories.find((category) => category.id === selectedId) ?? null;

    return (
        <>
            <Head title={t('nav.categories')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <div className="space-y-0.5">
                    <h2 className="text-xl font-semibold tracking-tight">{t('nav.categories')}</h2>
                    <p className="text-sm text-muted-foreground">{t('categories.description')}</p>
                </div>

                <NewCategoryForm colors={colors} />

                {selectedCategory ? (
                    <div className="max-w-3xl overflow-hidden rounded-(--radius-surface) border border-border bg-card">
                        <div className="flex items-end gap-2 border-b border-border p-4">
                            <div className="grid min-w-0 flex-1 gap-2 sm:max-w-64">
                                <Label htmlFor="category">{t('common.category')}</Label>
                                <Select
                                    value={String(selectedCategory.id)}
                                    onValueChange={(value) => {
                                        setSelectedId(Number(value));
                                        setEditingSubcategoryId(null);
                                    }}
                                >
                                    <SelectTrigger id="category" className="w-full">
                                        <SelectValue placeholder={t('categories.choose')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.map((category) => (
                                            <SelectItem key={category.id} value={String(category.id)}>
                                                <span className="flex items-center gap-2">
                                                    {categoryFillClass(category.color) !== '' && <span className={cn('size-3 shrink-0 rounded-full', categoryFillClass(category.color))} />}
                                                    {category.name}
                                                </span>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <MoveButtons form={CategoryPositionController.update.form(selectedCategory.id)} name={selectedCategory.name} isFirst={categories[0]?.id === selectedCategory.id} isLast={categories.at(-1)?.id === selectedCategory.id} size="icon" testId={`category-${selectedCategory.id}`} />
                            <EditIconButton
                                aria-pressed={editingCategoryId === selectedCategory.id}
                                aria-label={t('common.editNamed', { name: selectedCategory.name })}
                                onClick={() => setEditingCategoryId((current) => (current === selectedCategory.id ? null : selectedCategory.id))}
                                data-test={`edit-category-${selectedCategory.id}`}
                            />
                            <Dialog>
                                <DialogTrigger asChild>
                                    <IconButton icon={Trash2} tooltip={t('common.delete')} type="button" variant="destructive-soft" aria-label={t('common.deleteNamed', { name: selectedCategory.name })} data-test={`delete-category-${selectedCategory.id}`} />
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogTitle>{t('common.deleteQuestion', { name: selectedCategory.name })}</DialogTitle>
                                    <DialogDescription>{t('categories.deleteWarning', { name: selectedCategory.name })}</DialogDescription>
                                    <Form {...CategoryController.destroy.form(selectedCategory.id)} disableWhileProcessing>
                                        {({ processing }) => (
                                            <DialogFooter className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                <DialogClose asChild>
                                                    <Button type="button" variant="secondary">
                                                        {t('common.cancel')}
                                                    </Button>
                                                </DialogClose>
                                                <PendingButton type="submit" variant="destructive" pending={processing} pendingLabel={t('common.deleting')} data-test={`confirm-delete-category-${selectedCategory.id}`}>
                                                    {t('categories.delete')}
                                                </PendingButton>
                                            </DialogFooter>
                                        )}
                                    </Form>
                                </DialogContent>
                            </Dialog>
                        </div>
                        {editingCategoryId === selectedCategory.id && <UpdateCategoryForm key={selectedCategory.id} category={selectedCategory} colors={colors} onSaved={closeEditor} />}
                        <table className="w-full text-sm">
                            <caption className="sr-only">{t('categories.subcategory.list', { name: selectedCategory.name })}</caption>
                            <thead className="border-b border-border bg-muted/40 text-left">
                                <tr>
                                    <th className="px-4 py-3 font-medium">{t('common.subcategory')}</th>
                                    <th className="w-44 px-4 py-3">
                                        <span className="sr-only">{t('common.actions')}</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {selectedCategory.subcategories.length === 0 ? (
                                    <tr>
                                        <td colSpan={2} className="px-4 py-6 text-muted-foreground">
                                            {t('categories.subcategory.empty')}
                                        </td>
                                    </tr>
                                ) : (
                                    selectedCategory.subcategories.map((subcategory, position) => (
                                        <tr key={subcategory.id} className="border-b border-border/70 last:border-b-0">
                                            {editingSubcategoryId === subcategory.id ? (
                                                <td colSpan={2} className="px-4 py-3">
                                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                                                        <SubcategoryNameForm subcategoryId={subcategory.id} categoryId={selectedCategory.id} name={subcategory.name} color={subcategory.color ?? ''} colors={colors} onSaved={closeSubcategoryEditor} />
                                                        <div className="flex shrink-0 gap-1.5 sm:mt-6">
                                                            <SubcategoryActions subcategory={subcategory} categoryId={selectedCategory.id} categoryName={selectedCategory.name} editing onEdit={() => setEditingSubcategoryId((current) => (current === subcategory.id ? null : subcategory.id))} />
                                                        </div>
                                                    </div>
                                                </td>
                                            ) : (
                                                <>
                                                    <td className="px-4 py-2">
                                                        <span className="flex items-center gap-2">
                                                            {categoryFillClass(subcategory.color) !== '' && <span className={cn('size-3 shrink-0 rounded-full', categoryFillClass(subcategory.color))} />}
                                                            {subcategory.name}
                                                        </span>
                                                    </td>
                                                    <td className="px-2 py-1 text-right whitespace-nowrap">
                                                        <div className="flex justify-end gap-1.5">
                                                            <MoveButtons
                                                                form={SubcategoryPositionController.update.form({ category: selectedCategory.id, subcategory: subcategory.id })}
                                                                name={subcategory.name}
                                                                isFirst={position === 0}
                                                                isLast={position === selectedCategory.subcategories.length - 1}
                                                                testId={`subcategory-${subcategory.id}`}
                                                            />
                                                            <SubcategoryActions subcategory={subcategory} categoryId={selectedCategory.id} categoryName={selectedCategory.name} editing={false} onEdit={() => setEditingSubcategoryId((current) => (current === subcategory.id ? null : subcategory.id))} />
                                                        </div>
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>

                        <NewSubcategoryForm key={selectedCategory.id} categoryId={selectedCategory.id} categoryName={selectedCategory.name} colors={colors} />
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">{t('categories.empty')}</p>
                )}
            </div>
        </>
    );
}

CategoriesIndex.layout = {
    breadcrumbs: [
        {
            title: 'nav.categories',
            href: index(),
        },
    ],
} satisfies PageLayout;
