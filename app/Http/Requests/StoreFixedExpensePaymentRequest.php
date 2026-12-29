<?php

namespace App\Http\Requests;

use App\Concerns\AmountValidationRules;
use App\Concerns\HasYearRange;
use App\Concerns\SavesUniqueRecords;
use App\Enums\Month;
use App\Models\FixedExpense;
use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreFixedExpensePaymentRequest extends FormRequest
{
    use AmountValidationRules, HasYearRange, SavesUniqueRecords;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): Response
    {
        $fixedExpense = $this->route('fixedExpense');

        if (! $fixedExpense instanceof FixedExpense) {
            return Response::denyAsNotFound();
        }

        return Gate::inspect('pay', $fixedExpense);
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $fixedExpense = $this->route('fixedExpense');

        $this->errorBag = 'payment-'.($fixedExpense instanceof FixedExpense ? $fixedExpense->id : 'unknown');
        $this->normalizeAmount();
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'month' => ['required', Rule::enum(Month::class)],
            'year' => $this->yearRules(),
            'amount' => $this->amountRules(),
        ];
    }

    /**
     * Reject a month that is already paid.
     *
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $fixedExpense = $this->route('fixedExpense');

                if (! $fixedExpense instanceof FixedExpense) {
                    abort(404);
                }

                $alreadyPaid = $fixedExpense->payments()
                    ->where('year', $this->integer('year'))
                    ->where('month', $this->integer('month'))
                    ->exists();

                if ($alreadyPaid) {
                    $validator->errors()->add('amount', $this->duplicateError()['amount']);

                    return;
                }

                if ($fixedExpense->startsAfter($this->integer('year'), $this->integer('month'))) {
                    $validator->errors()->add('amount', 'This month is before the expense starts.');
                }

                if ($fixedExpense->endedBefore($this->integer('year'), $this->integer('month'))) {
                    $validator->errors()->add('amount', 'This month is after the expense ended.');
                }

                if ($fixedExpense->pausedDuring($this->integer('year'), $this->integer('month'))) {
                    $validator->errors()->add('amount', 'This expense is paused in this month.');
                }
            },
        ];
    }

    /**
     * The field and message to show when the record already exists.
     *
     * @return array{amount: string}
     */
    protected function duplicateError(): array
    {
        return ['amount' => __('This expense is already marked paid for this month.')];
    }
}
