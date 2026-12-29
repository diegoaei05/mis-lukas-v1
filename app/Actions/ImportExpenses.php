<?php

namespace App\Actions;

use App\Enums\Currency;
use App\Enums\Month;
use App\Models\Category;
use App\Models\Expense;
use App\Models\ExpenseType;
use App\Models\Subcategory;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Saves the expenses read from a CSV file, and leaves out the ones the user already has.
 *
 * @phpstan-import-type ExpenseRow from ReadExpenseCsv
 */
class ImportExpenses
{
    private const int INSERT_SIZE = 500;

    /**
     * Describe what an import would do, without saving anything.
     *
     * @param  list<ExpenseRow>  $rows
     * @return array{total: int, new: int, saved: int, soles: numeric-string, dollars: numeric-string, newTypes: list<string>, newCategories: list<string>, newSubcategories: list<string>}
     */
    public function preview(User $user, int $year, array $rows): array
    {
        $newRows = $this->newRows($user, $year, $rows);
        $types = $this->typeIds($user);
        $categories = $this->categoryIds($user);
        $subcategories = $this->subcategoryIds($user);

        $newTypes = [];
        $newCategories = [];
        $newSubcategories = [];
        $totals = [Currency::Pen->value => '0.00', Currency::Usd->value => '0.00'];

        foreach ($newRows as $row) {
            $totals[$row['currency']->value] = bcadd($totals[$row['currency']->value], $row['amount'], 2);

            if (! isset($types[$this->key($row['type'])])) {
                $newTypes[$this->key($row['type'])] ??= $row['type'];
            }

            if ($row['category'] === null) {
                continue;
            }

            if (! isset($categories[$this->key($row['category'])])) {
                $newCategories[$this->key($row['category'])] ??= $row['category'];
            }

            if ($row['subcategory'] !== null && ! isset($subcategories[$this->key($row['category'], $row['subcategory'])])) {
                $newSubcategories[$this->key($row['category'], $row['subcategory'])] ??= $row['category'].' → '.$row['subcategory'];
            }
        }

        return [
            'total' => count($rows),
            'new' => count($newRows),
            'saved' => count($rows) - count($newRows),
            'soles' => $totals[Currency::Pen->value],
            'dollars' => $totals[Currency::Usd->value],
            'newTypes' => array_values($newTypes),
            'newCategories' => array_values($newCategories),
            'newSubcategories' => array_values($newSubcategories),
        ];
    }

    /**
     * Save every new row, or none of them, and return how many were saved.
     *
     * The user is locked first, so that the same file sent twice at the same moment is saved once.
     *
     * @param  list<ExpenseRow>  $rows
     */
    public function handle(User $user, int $year, array $rows): int
    {
        return DB::transaction(function () use ($user, $year, $rows): int {
            User::query()->whereKey($user->id)->lockForUpdate()->first();

            $newRows = $this->newRows($user, $year, $rows);
            $types = $this->typeIds($user);
            $categories = $this->categoryIds($user);
            $subcategories = $this->subcategoryIds($user);
            $now = now();
            $records = [];

            foreach ($newRows as $row) {
                $categoryId = null;
                $subcategoryId = null;

                $typeId = $types[$this->key($row['type'])] ??= $user->expenseTypes()->create(['acronym' => $row['type'], 'description' => $row['type']])->id;

                if ($row['category'] !== null) {
                    $categoryId = $categories[$this->key($row['category'])] ??= $user->categories()->create(['name' => $row['category']])->id;
                }

                if ($row['category'] !== null && $row['subcategory'] !== null) {
                    $subcategoryId = $subcategories[$this->key($row['category'], $row['subcategory'])] ??= Category::query()->findOrFail($categoryId)->subcategories()->create(['name' => $row['subcategory']])->id;
                }

                $records[] = [
                    'user_id' => $user->id,
                    'expense_type_id' => $typeId,
                    'category_id' => $categoryId,
                    'subcategory_id' => $subcategoryId,
                    'month' => $row['month']->value,
                    'year' => $year,
                    'concept' => $row['concept'],
                    'currency' => $row['currency']->value,
                    'amount' => $row['amount'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            foreach (array_chunk($records, self::INSERT_SIZE) as $chunk) {
                Expense::query()->insert($chunk);
            }

            return count($records);
        });
    }

    /**
     * Leave out the rows the user already has in that year.
     *
     * Each saved expense accounts for one row, so three equal rows with two of them saved leave one new row.
     *
     * @param  list<ExpenseRow>  $rows
     * @return list<ExpenseRow>
     */
    private function newRows(User $user, int $year, array $rows): array
    {
        $saved = $user->expenses()
            ->where('year', $year)
            ->with(['expenseType', 'category', 'subcategory.category'])
            ->get()
            ->countBy(fn (Expense $expense): string => $this->expenseKey([
                'month' => $expense->month,
                'type' => $expense->expenseType->acronym,
                'concept' => $expense->concept,
                'category' => ($expense->category ?? $expense->subcategory?->category)?->name,
                'subcategory' => $expense->subcategory?->name,
                'currency' => $expense->currency,
                'amount' => $expense->amount,
            ]))
            ->all();

        $newRows = [];

        foreach ($rows as $row) {
            $key = $this->expenseKey($row);

            if (($saved[$key] ?? 0) > 0) {
                $saved[$key]--;

                continue;
            }

            $newRows[] = $row;
        }

        return $newRows;
    }

    /**
     * @return array<string, int>
     */
    private function typeIds(User $user): array
    {
        return $user->expenseTypes()->get()
            ->mapWithKeys(fn (ExpenseType $type): array => [$this->key($type->acronym) => $type->id])
            ->all();
    }

    /**
     * @return array<string, int>
     */
    private function categoryIds(User $user): array
    {
        return $user->categories()->get()
            ->mapWithKeys(fn (Category $category): array => [$this->key($category->name) => $category->id])
            ->all();
    }

    /**
     * @return array<string, int>
     */
    private function subcategoryIds(User $user): array
    {
        return Subcategory::query()
            ->whereRelation('category', 'user_id', '=', $user->id)
            ->with('category')
            ->get()
            ->mapWithKeys(fn (Subcategory $subcategory): array => [$this->key($subcategory->category->name, $subcategory->name) => $subcategory->id])
            ->all();
    }

    /**
     * Equal expenses share this key. In the concept, accents and symbols do make a difference.
     *
     * @param  array{month: Month, type: string, concept: string, category: string|null, subcategory: string|null, currency: Currency, amount: string}  $expense
     */
    private function expenseKey(array $expense): string
    {
        $names = $this->key($expense['type'], $expense['category'] ?? '', $expense['subcategory'] ?? '');

        return implode("\n", [$expense['month']->value, $names, Str::lower(Str::squish($expense['concept'])), $expense['currency']->value, $expense['amount']]);
    }

    /**
     * Compare names the way MySQL does: capital letters, accents, and extra spaces do not make them different.
     */
    private function key(string ...$parts): string
    {
        return implode("\n", array_map(fn (string $part): string => Str::lower(Str::ascii(Str::squish($part))), $parts));
    }
}
