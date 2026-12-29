<?php

namespace App\Http\Requests;

use App\Enums\Month;
use App\Models\FixedExpense;
use Closure;
use Illuminate\Auth\Access\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateFixedExpenseRequest extends StoreFixedExpenseRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): Response
    {
        $fixedExpense = $this->fixedExpense();

        if ($fixedExpense === null) {
            return Response::denyAsNotFound();
        }

        return Gate::inspect('update', $fixedExpense);
    }

    /**
     * The error bag the form reads its messages from.
     */
    protected function errorBagName(): string
    {
        return 'updateFixedExpense-'.($this->fixedExpense()->id ?? 'unknown');
    }

    /**
     * The expense being edited, which may keep its own name.
     */
    protected function fixedExpense(): ?FixedExpense
    {
        $fixedExpense = $this->route('fixedExpense');

        return $fixedExpense instanceof FixedExpense ? $fixedExpense : null;
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();

        $amounts = $this->input('amounts');

        if (! is_array($amounts)) {
            return;
        }

        $this->merge(['amounts' => array_map(fn (mixed $row): mixed => is_array($row) ? [
            ...$row,
            'amount' => $this->withDecimalPoint($row['amount'] ?? null),
            'paused' => filter_var($row['paused'] ?? false, FILTER_VALIDATE_BOOL),
        ] : $row, $amounts)]);
    }

    /**
     * Each amount applies from its first month until the next one starts. An empty first month means always.
     *
     * The end fields must be sent, so that a form without them cannot resume an ended expense.
     *
     * @return array<string, array<mixed>>
     */
    protected function amountFieldRules(): array
    {
        $year = ['integer', 'between:'.self::MIN_YEAR.','.self::MAX_YEAR];

        return [
            'amounts' => ['required', 'list'],
            'amounts.*' => ['array'],
            'amounts.*.paused' => ['boolean'],
            'amounts.*.amount' => ['exclude_if:amounts.*.paused,true', ...$this->amountRules()],
            'amounts.*.started_month' => ['nullable', 'required_with:amounts.*.started_year', Rule::enum(Month::class)],
            'amounts.*.started_year' => ['nullable', 'required_with:amounts.*.started_month', ...$year],
            'ended_month' => ['present', 'nullable', 'required_with:ended_year', Rule::enum(Month::class)],
            'ended_year' => ['present', 'nullable', 'required_with:ended_month', ...$year],
        ];
    }

    /**
     * Name the fields inside the list the way the form labels them.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'amounts.*.amount' => __('amount'),
            'amounts.*.started_month' => __('month'),
            'amounts.*.started_year' => __('year'),
        ];
    }

    /**
     * The amounts to save. A paused row has no amount.
     *
     * @return list<array{amount: string|null, started_year: int|null, started_month: int|null}>
     */
    public function amounts(): array
    {
        $rows = [];

        foreach ($this->validated('amounts') as $row) {
            $rows[] = [
                'amount' => isset($row['amount']) ? (string) $row['amount'] : null,
                'started_year' => isset($row['started_year']) ? (int) $row['started_year'] : null,
                'started_month' => isset($row['started_month']) ? (int) $row['started_month'] : null,
            ];
        }

        return $rows;
    }

    /**
     * Check the same choices as a new expense, then the months and the currency.
     *
     * @return array<int, Closure>
     */
    public function after(): array
    {
        return [
            ...parent::after(),
            $this->rejectConflictingMonths(...),
            $this->rejectCurrencyChangeOnPaidExpense(...),
        ];
    }

    /**
     * Two amounts cannot start in the same month, and the expense cannot end before its last amount starts.
     */
    private function rejectConflictingMonths(Validator $validator): void
    {
        if ($validator->errors()->isNotEmpty()) {
            return;
        }

        $starts = [];

        foreach ($this->input('amounts') as $index => $row) {
            $start = [(int) ($row['started_year'] ?? 0), (int) ($row['started_month'] ?? 0)];

            if (in_array($start, $starts, true)) {
                $validator->errors()->add("amounts.{$index}.started_month", 'Another amount already starts in this month.');
            }

            $starts[] = $start;
        }

        if ($starts !== [] && $this->filled('ended_year') && [$this->integer('ended_year'), $this->integer('ended_month')] < max($starts)) {
            $validator->errors()->add('ended_month', 'The expense cannot end before its last amount starts.');
        }
    }

    /**
     * A payment has no currency of its own, so a new currency would change what was paid.
     */
    private function rejectCurrencyChangeOnPaidExpense(Validator $validator): void
    {
        $fixedExpense = $this->fixedExpense();

        if ($fixedExpense === null || $validator->errors()->isNotEmpty()) {
            return;
        }

        if ($this->input('currency') !== $fixedExpense->currency->value && $fixedExpense->payments()->exists()) {
            $validator->errors()->add('currency', 'The currency cannot change after a month has been marked paid.');
        }
    }
}
