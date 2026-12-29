<?php

namespace App\Http\Requests;

use App\Concerns\AmountValidationRules;
use App\Concerns\HasYearRange;
use App\Concerns\SavesUniqueRecords;
use App\Enums\Currency;
use App\Enums\Month;
use App\Models\ExpenseType;
use App\Models\FixedExpense;
use App\Models\Subcategory;
use Closure;
use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreFixedExpenseRequest extends FormRequest
{
    use AmountValidationRules, HasYearRange, SavesUniqueRecords;

    private ?ExpenseType $resolvedExpenseType = null;

    private ?Subcategory $resolvedSubcategory = null;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool|Response
    {
        return true;
    }

    /**
     * The error bag the form reads its messages from.
     */
    protected function errorBagName(): string
    {
        return 'createFixedExpense';
    }

    /**
     * The expense being edited. A new expense has none.
     */
    protected function fixedExpense(): ?FixedExpense
    {
        return null;
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $this->errorBag = $this->errorBagName();
        $this->normalizeAmount();

        $fields = [];

        $name = $this->input('name');

        if (is_string($name)) {
            $fields['name'] = trim($name);
        }

        if ($fields !== []) {
            $this->merge($fields);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => [
                'required',
                'string',
                'max:255',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! is_string($value) || $value === '') {
                        return;
                    }

                    $taken = FixedExpense::query()
                        ->where('user_id', $this->user()->id)
                        ->whereKeyNot($this->fixedExpense()?->id)
                        ->whereRaw('LOWER(name) = ?', [mb_strtolower($value)])
                        ->exists();

                    if ($taken) {
                        $fail($this->duplicateError()[$attribute]);
                    }
                },
            ],
            'expense_type_id' => ['required', 'integer'],
            'category_id' => ['required', 'integer'],
            'subcategory_id' => ['required', 'integer'],
            'currency' => ['required', 'string', Rule::enum(Currency::class)],
            ...$this->amountFieldRules(),
            'view_month' => ['nullable', 'integer'],
            'view_year' => ['nullable', 'integer'],
        ];
    }

    /**
     * A new expense has one amount, and the first month it applies.
     *
     * @return array<string, array<mixed>>
     */
    protected function amountFieldRules(): array
    {
        return [
            'amount' => $this->amountRules(),
            'started_month' => ['required', Rule::enum(Month::class)],
            'started_year' => $this->yearRules(),
        ];
    }

    /**
     * The signed-in user's expense type chosen for this expense.
     */
    public function expenseType(): ExpenseType
    {
        if ($this->resolvedExpenseType === null) {
            abort(404);
        }

        return $this->resolvedExpenseType;
    }

    /**
     * The signed-in user's subcategory chosen for this expense.
     */
    public function subcategory(): Subcategory
    {
        if ($this->resolvedSubcategory === null) {
            abort(404);
        }

        return $this->resolvedSubcategory;
    }

    /**
     * Reject a type, category, or subcategory the user does not own.
     *
     * @return array<int, Closure>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $user = $this->user();

                $expenseType = $user->expenseTypes()->find($this->integer('expense_type_id'));
                $category = $user->categories()->find($this->integer('category_id'));
                $subcategory = Subcategory::query()
                    ->whereKey($this->integer('subcategory_id'))
                    ->whereHas('category', fn ($query) => $query->where('user_id', $user->id))
                    ->first();

                if (! $expenseType instanceof ExpenseType || $category === null || $subcategory === null) {
                    abort(404);
                }

                if ($subcategory->category_id !== $category->id) {
                    $validator->errors()->add(
                        'subcategory_id',
                        'The subcategory does not belong to the selected category.',
                    );

                    return;
                }

                $this->resolvedExpenseType = $expenseType;
                $this->resolvedSubcategory = $subcategory;
            },
        ];
    }

    /**
     * The field and message to show when the record already exists.
     *
     * @return array{name: string}
     */
    protected function duplicateError(): array
    {
        return ['name' => __('You already have a fixed expense with this name.')];
    }
}
