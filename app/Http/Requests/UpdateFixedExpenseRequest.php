<?php

namespace App\Http\Requests;

use App\Models\FixedExpense;
use Closure;
use Illuminate\Auth\Access\Response;
use Illuminate\Support\Facades\Gate;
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
     * Check the same choices as a new expense, then that the currency may still change.
     *
     * @return array<int, Closure>
     */
    public function after(): array
    {
        return [
            ...parent::after(),
            $this->rejectCurrencyChangeOnPaidExpense(...),
        ];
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
