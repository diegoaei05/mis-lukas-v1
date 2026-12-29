<?php

namespace App\Concerns;

trait AmountValidationRules
{
    /**
     * Get the validation rules for an amount of money.
     *
     * @return list<string>
     */
    protected function amountRules(): array
    {
        return ['required', 'numeric', 'gt:0', 'decimal:0,2', 'max:9999999999.99'];
    }

    /**
     * Read a comma decimal in the amount field.
     */
    protected function normalizeAmount(): void
    {
        if ($this->has('amount')) {
            $this->merge(['amount' => $this->withDecimalPoint($this->input('amount'))]);
        }
    }

    /**
     * Read a comma decimal such as 45,00 as 45.00.
     */
    protected function withDecimalPoint(mixed $amount): mixed
    {
        if (is_string($amount) && str_contains($amount, ',') && ! str_contains($amount, '.')) {
            return str_replace(',', '.', trim($amount));
        }

        return $amount;
    }
}
