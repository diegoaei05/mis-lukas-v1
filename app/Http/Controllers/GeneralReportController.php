<?php

namespace App\Http\Controllers;

use App\Concerns\HasYearRange;
use App\Enums\Currency;
use App\Enums\Month;
use App\Models\Category;
use App\Models\Expense;
use App\Models\FixedExpense;
use App\Models\FixedExpensePayment;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class GeneralReportController extends Controller
{
    use HasYearRange;

    /**
     * Show the signed-in user's fixed expenses and variable expenses for one year.
     */
    public function index(Request $request): Response
    {
        $year = $this->yearOrCurrent($request->integer('year'));

        $recordedYears = $request->user()
            ->expenses()
            ->distinct()
            ->orderBy('year')
            ->pluck('year')
            ->map(fn (mixed $recordedYear): int => (int) $recordedYear);

        $paidYears = FixedExpensePayment::query()
            ->whereIn('fixed_expense_id', $request->user()->fixedExpenses()->select('id'))
            ->distinct()
            ->pluck('year')
            ->map(fn (mixed $paidYear): int => (int) $paidYear);

        $years = $this->yearOptions($year, $recordedYears->merge($paidYears));

        $categories = $request->user()
            ->categories()
            ->inOrder()
            ->with(['subcategories' => fn ($query) => $query->inOrder()])
            ->get();

        $fixedExpenses = $request->user()
            ->fixedExpenses()
            ->inOrder()
            ->with([
                'amounts',
                'subcategory',
                'payments' => fn ($query) => $query->where('year', $year),
            ])
            ->get();

        $groups = $this->fixedGroups($categories, $fixedExpenses, $year);

        $variableGroups = $this->variableGroups(
            $categories,
            $request->user()->expenses()->where('year', $year)->get(),
            $fixedExpenses,
        );

        $totals = $this->sumMonths(array_column($groups, 'totals'));
        $variableTotals = $this->sumMonths(array_column($variableGroups, 'totals'));

        return Inertia::render('general-report/index', [
            'groups' => $groups,
            'totals' => $totals,
            'variableGroups' => $variableGroups,
            'variableTotals' => $variableTotals,
            'combinedTotals' => $this->sumMonths([$totals, $variableTotals]),
            'year' => $year,
            'years' => $years,
            'months' => array_map(fn (Month $month): array => [
                'value' => $month->value,
                'label' => $month->label(),
            ], Month::cases()),
        ]);
    }

    /**
     * List each category that has fixed expenses, with twelve month cells for every expense.
     *
     * @param  Collection<int, Category>  $categories
     * @param  Collection<int, FixedExpense>  $fixedExpenses
     * @return list<array{category: string, color: string|null, expenses: list<array{id: int, name: string, months: array<int, array{month: int, soles: numeric-string|null, dollars: numeric-string|null, paid: bool, changed: bool, dashSoles: bool, dashDollars: bool}>}>, totals: array<int, array{month: int, soles: numeric-string|null, dollars: numeric-string|null}>}>
     */
    private function fixedGroups(Collection $categories, Collection $fixedExpenses, int $year): array
    {
        $expensesByCategory = $fixedExpenses->groupBy(fn (FixedExpense $fixedExpense): int => $fixedExpense->subcategory->category_id);
        $groups = [];

        foreach ($categories as $category) {
            $rows = [];

            foreach ($expensesByCategory->get($category->id, []) as $fixedExpense) {
                $rows[] = [
                    'id' => $fixedExpense->id,
                    'name' => $fixedExpense->name,
                    'months' => $this->expenseMonths($fixedExpense, $year),
                ];
            }

            if ($rows === []) {
                continue;
            }

            $groups[] = [
                'category' => $category->name,
                'color' => $category->color?->value,
                'expenses' => $rows,
                'totals' => $this->sumMonths(array_column($rows, 'months')),
            ];
        }

        return $groups;
    }

    /**
     * List every category and its subcategories, with the year's variable expenses summed into each subcategory.
     *
     * A subcategory used by a fixed expense is left out in a year with no variable expenses in it.
     *
     * @param  Collection<int, Category>  $categories
     * @param  Collection<int, Expense>  $expenses
     * @param  Collection<int, FixedExpense>  $fixedExpenses
     * @return list<array{category: string, color: string|null, subcategories: list<array{id: int, name: string, months: array<int, array{month: int, soles: numeric-string|null, dollars: numeric-string|null}>}>, totals: array<int, array{month: int, soles: numeric-string|null, dollars: numeric-string|null}>}>
     */
    private function variableGroups(Collection $categories, Collection $expenses, Collection $fixedExpenses): array
    {
        $fixedSubcategoryIds = $fixedExpenses->pluck('subcategory_id')->flip();
        $expensesBySubcategory = $expenses->whereNotNull('subcategory_id')->groupBy('subcategory_id');
        $expensesByCategoryOnly = $expenses->whereNull('subcategory_id')->whereNotNull('category_id')->groupBy('category_id');
        $unassigned = $expenses->whereNull('subcategory_id')->whereNull('category_id');
        $groups = [];

        foreach ($categories as $category) {
            $rows = [];

            foreach ($category->subcategories as $subcategory) {
                if ($fixedSubcategoryIds->has($subcategory->id) && ! $expensesBySubcategory->has($subcategory->id)) {
                    continue;
                }

                $rows[] = [
                    'id' => $subcategory->id,
                    'name' => $subcategory->name,
                    'months' => $this->subcategoryMonths($expensesBySubcategory->get($subcategory->id, collect())),
                ];
            }

            if ($expensesByCategoryOnly->has($category->id)) {
                $rows[] = [
                    'id' => 0,
                    'name' => __('No subcategory'),
                    'months' => $this->subcategoryMonths($expensesByCategoryOnly->get($category->id, collect())),
                ];
            }

            if ($rows === []) {
                continue;
            }

            $groups[] = [
                'category' => $category->name,
                'color' => $category->color?->value,
                'subcategories' => $rows,
                'totals' => $this->sumMonths(array_column($rows, 'months')),
            ];
        }

        if ($unassigned->isNotEmpty()) {
            $months = $this->subcategoryMonths($unassigned);

            $groups[] = [
                'category' => __('No category'),
                'color' => null,
                'subcategories' => [['id' => 0, 'name' => __('No subcategory'), 'months' => $months]],
                'totals' => $this->sumMonths([$months]),
            ];
        }

        return $groups;
    }

    /**
     * Build the twelve month cells for one expense.
     *
     * A recorded payment replaces the usual amount for that month.
     * A month before the expense starts, in a pause, or after it ended, with no payment, is a dash and is left out of the totals.
     *
     * @return array<int, array{month: int, soles: numeric-string|null, dollars: numeric-string|null, paid: bool, changed: bool, dashSoles: bool, dashDollars: bool}>
     */
    private function expenseMonths(FixedExpense $fixedExpense, int $year): array
    {
        $payments = $fixedExpense->payments->keyBy(fn ($payment) => $payment->month->value);

        return array_map(function (Month $month) use ($fixedExpense, $payments, $year): array {
            $payment = $payments->get($month->value);
            $usualAmount = $fixedExpense->usualAmountDuring($year, $month->value);
            $amount = $fixedExpense->amountDuring($year, $month->value, $payment);
            $changed = $payment !== null && $usualAmount !== null && bccomp($payment->amount, $usualAmount, 2) !== 0;
            $dash = $amount === null;

            return [
                'month' => $month->value,
                'soles' => $fixedExpense->currency === Currency::Pen ? $amount : null,
                'dollars' => $fixedExpense->currency === Currency::Usd ? $amount : null,
                'paid' => $payment !== null,
                'changed' => $changed,
                'dashSoles' => $dash && $fixedExpense->currency === Currency::Pen,
                'dashDollars' => $dash && $fixedExpense->currency === Currency::Usd,
            ];
        }, Month::cases());
    }

    /**
     * Sum one subcategory's variable expenses into the twelve month cells.
     *
     * A month with no purchase stays empty.
     *
     * @param  Collection<int, Expense>  $expenses
     * @return array<int, array{month: int, soles: numeric-string|null, dollars: numeric-string|null}>
     */
    private function subcategoryMonths(Collection $expenses): array
    {
        $byMonth = $expenses->groupBy(fn (Expense $expense): int => $expense->month->value);

        return array_map(function (Month $month) use ($byMonth): array {
            $soles = null;
            $dollars = null;

            foreach ($byMonth->get($month->value, collect()) as $expense) {
                if ($expense->currency === Currency::Pen) {
                    $soles = $this->addMoney($soles, $expense->amount);
                } else {
                    $dollars = $this->addMoney($dollars, $expense->amount);
                }
            }

            return [
                'month' => $month->value,
                'soles' => $soles,
                'dollars' => $dollars,
            ];
        }, Month::cases());
    }

    /**
     * Add Soles and Dólares down a set of month rows.
     *
     * @param  array<int, array<int, array{month: int, soles: numeric-string|null, dollars: numeric-string|null}>>  $monthRows
     * @return array<int, array{month: int, soles: numeric-string|null, dollars: numeric-string|null}>
     */
    private function sumMonths(array $monthRows): array
    {
        return array_map(function (Month $month) use ($monthRows): array {
            $soles = null;
            $dollars = null;

            foreach ($monthRows as $row) {
                foreach ($row as $cell) {
                    if ($cell['month'] !== $month->value) {
                        continue;
                    }

                    $soles = $this->addMoney($soles, $cell['soles']);
                    $dollars = $this->addMoney($dollars, $cell['dollars']);
                }
            }

            return ['month' => $month->value, 'soles' => $soles, 'dollars' => $dollars];
        }, Month::cases());
    }

    /**
     * Add two money strings. An empty side leaves the other side unchanged.
     *
     * @param  numeric-string|null  $left
     * @param  numeric-string|null  $right
     * @return numeric-string|null
     */
    private function addMoney(?string $left, ?string $right): ?string
    {
        if ($right === null) {
            return $left;
        }

        if ($left === null) {
            return $right;
        }

        return bcadd($left, $right, 2);
    }
}
