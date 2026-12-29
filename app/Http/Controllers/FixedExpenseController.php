<?php

namespace App\Http\Controllers;

use App\Concerns\HasYearRange;
use App\Enums\Currency;
use App\Enums\Month;
use App\Http\Requests\StoreFixedExpenseRequest;
use App\Http\Requests\UpdateFixedExpenseRequest;
use App\Models\Category;
use App\Models\ExpenseType;
use App\Models\FixedExpense;
use App\Models\FixedExpenseAmount;
use App\Models\FixedExpensePayment;
use App\Models\Subcategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class FixedExpenseController extends Controller
{
    use HasYearRange;

    /**
     * Show the signed-in user's fixed expenses for one month.
     */
    public function index(Request $request): Response
    {
        [$month, $year] = $this->period($request->integer('month'), $request->integer('year'));

        $paidYears = FixedExpensePayment::query()
            ->whereIn('fixed_expense_id', $request->user()->fixedExpenses()->select('id'))
            ->distinct()
            ->orderBy('year')
            ->pluck('year')
            ->map(fn (mixed $paidYear): int => (int) $paidYear);

        $years = $this->yearOptions($year, $paidYears);

        $categoryOrder = $request->user()->categories()->inOrder()->pluck('id')->flip();

        $fixedExpenses = $request->user()
            ->fixedExpenses()
            ->with([
                'amounts',
                'expenseType',
                'subcategory.category',
                'payments' => fn ($query) => $query->where('year', $year)->where('month', $month),
            ])
            ->inOrder()
            ->get()
            ->sortBy(fn (FixedExpense $fixedExpense): int => (int) $categoryOrder->get($fixedExpense->subcategory->category_id))
            ->values()
            ->map(function (FixedExpense $fixedExpense) use ($month, $year) {
                $payment = $fixedExpense->payments->first();
                $amount = $fixedExpense->usualAmountDuring($year, $month);

                return [
                    'id' => $fixedExpense->id,
                    'name' => $fixedExpense->name,
                    'type' => $fixedExpense->expenseType->acronym,
                    'expenseTypeId' => $fixedExpense->expense_type_id,
                    'category' => $fixedExpense->subcategory->category->name,
                    'categoryId' => $fixedExpense->subcategory->category_id,
                    'categoryColor' => $fixedExpense->subcategory->category->color?->value,
                    'subcategory' => $fixedExpense->subcategory->name,
                    'subcategoryId' => $fixedExpense->subcategory_id,
                    'currency' => $fixedExpense->currency->value,
                    'amount' => $amount,
                    'soles' => $fixedExpense->currency === Currency::Pen ? $amount : null,
                    'dollars' => $fixedExpense->currency === Currency::Usd ? $amount : null,
                    'paidAmount' => $payment?->amount,
                    'active' => $amount !== null,
                    'status' => $fixedExpense->statusLabel($year, $month),
                    'amounts' => $fixedExpense->amounts->map(fn (FixedExpenseAmount $amount): array => [
                        'amount' => $amount->amount,
                        'startedYear' => $amount->started_year,
                        'startedMonth' => $amount->started_month?->value,
                    ])->all(),
                    'endedYear' => $fixedExpense->ended_year,
                    'endedMonth' => $fixedExpense->ended_month?->value,
                ];
            })
            ->all();

        $expenseTypes = $request->user()
            ->expenseTypes()
            ->orderBy('acronym')
            ->get(['id', 'acronym', 'description'])
            ->map(fn (ExpenseType $expenseType): array => [
                'id' => $expenseType->id,
                'acronym' => $expenseType->acronym,
                'description' => $expenseType->description,
            ])
            ->all();

        $categories = $request->user()
            ->categories()
            ->with(['subcategories' => function ($query) {
                $query->orderBy('name')->select(['id', 'category_id', 'name']);
            }])
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (Category $category): array => [
                'id' => $category->id,
                'name' => $category->name,
                'subcategories' => $category->subcategories
                    ->map(fn (Subcategory $subcategory): array => [
                        'id' => $subcategory->id,
                        'name' => $subcategory->name,
                    ])
                    ->all(),
            ])
            ->all();

        return Inertia::render('fixed-expenses/index', [
            'fixedExpenses' => $fixedExpenses,
            'expenseTypes' => $expenseTypes,
            'categories' => $categories,
            'month' => $month,
            'year' => $year,
            'years' => $years,
            'months' => array_map(fn (Month $monthOption): array => [
                'value' => $monthOption->value,
                'label' => $monthOption->label(),
                'short' => $monthOption->short(),
            ], Month::cases()),
            'currencies' => array_map(fn (Currency $currency): array => [
                'value' => $currency->value,
                'label' => $currency->label(),
            ], Currency::cases()),
        ]);
    }

    /**
     * Store a fixed expense for the signed-in user.
     */
    public function store(StoreFixedExpenseRequest $request): RedirectResponse
    {
        $fixedExpense = new FixedExpense($request->safe()->only(['name', 'currency']));
        $fixedExpense->expenseType()->associate($request->expenseType());
        $fixedExpense->subcategory()->associate($request->subcategory());
        $request->saveUnique(function () use ($request, $fixedExpense): void {
            $request->user()->fixedExpenses()->save($fixedExpense);
            $fixedExpense->amounts()->create($request->safe()->only(['amount', 'started_year', 'started_month']));
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Fixed expense created.')]);

        [$month, $year] = $this->period($request->integer('view_month'), $request->integer('view_year'));

        return to_route('fixed-expenses.index', ['month' => $month, 'year' => $year]);
    }

    /**
     * Update a fixed expense for the signed-in user.
     */
    public function update(UpdateFixedExpenseRequest $request, FixedExpense $fixedExpense): RedirectResponse
    {
        $fixedExpense->fill($request->safe()->only([
            'name',
            'currency',
            'ended_year',
            'ended_month',
        ]));
        $fixedExpense->expenseType()->associate($request->expenseType());

        if ($fixedExpense->subcategory->category_id !== $request->subcategory()->category_id) {
            $fixedExpense->position = null;
        }

        $fixedExpense->subcategory()->associate($request->subcategory());
        $request->saveUnique(function () use ($request, $fixedExpense): void {
            $fixedExpense->save();
            $fixedExpense->replaceAmounts($request->amounts());
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Fixed expense updated.')]);

        [$month, $year] = $this->period($request->integer('view_month'), $request->integer('view_year'));

        return to_route('fixed-expenses.index', ['month' => $month, 'year' => $year]);
    }

    /**
     * Delete a fixed expense and the months already marked paid.
     */
    public function destroy(Request $request, FixedExpense $fixedExpense): RedirectResponse
    {
        Gate::authorize('delete', $fixedExpense);

        $fixedExpense->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Fixed expense deleted.')]);

        [$month, $year] = $this->period($request->integer('view_month'), $request->integer('view_year'));

        return to_route('fixed-expenses.index', ['month' => $month, 'year' => $year]);
    }

    /**
     * Keep a requested month and year inside the range the form allows.
     *
     * @return array{0: int, 1: int}
     */
    private function period(int $month, int $year): array
    {
        if (Month::tryFrom($month) === null) {
            $month = (int) now()->month;
        }

        return [$month, $this->yearOrCurrent($year)];
    }
}
