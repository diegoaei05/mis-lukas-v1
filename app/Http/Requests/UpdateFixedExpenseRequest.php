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
     * An empty start means the expense has always applied, and an empty end means it still does.
     *
     * The end fields must be sent, so that a form without them cannot resume an ended expense.
     *
     * @return array<string, array<mixed>>
     */
    protected function periodRules(): array
    {
        $year = ['integer', 'between:'.self::MIN_YEAR.','.self::MAX_YEAR];

        return [
            'started_month' => ['present', 'nullable', 'required_with:started_year', Rule::enum(Month::class)],
            'started_year' => ['present', 'nullable', 'required_with:started_month', ...$year],
            'ended_month' => ['present', 'nullable', 'required_with:ended_year', Rule::enum(Month::class)],
            'ended_year' => ['present', 'nullable', 'required_with:ended_month', ...$year],
        ];
    }

    /**
     * Check the same choices as a new expense, then the period and the currency.
     *
     * @return array<int, Closure>
     */
    public function after(): array
    {
        return [
            ...parent::after(),
            $this->rejectEndBeforeStart(...),
            $this->rejectCurrencyChangeOnPaidExpense(...),
        ];
    }

    private function rejectEndBeforeStart(Validator $validator): void
    {
        if ($validator->errors()->isNotEmpty() || ! $this->filled(['started_year', 'ended_year'])) {
            return;
        }

        $start = [$this->integer('started_year'), $this->integer('started_month')];
        $end = [$this->integer('ended_year'), $this->integer('ended_month')];

        if ($end < $start) {
            $validator->errors()->add('ended_month', 'The last month cannot be before the first month.');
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
