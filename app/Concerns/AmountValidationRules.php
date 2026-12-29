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
     * Read a comma decimal such as 45,00 as 45.00.
     */
    protected function normalizeAmount(): void
    {
        $amount = $this->input('amount');

        if (is_string($amount) && str_contains($amount, ',') && ! str_contains($amount, '.')) {
            $this->merge(['amount' => str_replace(',', '.', trim($amount))]);
        }
    }
}
