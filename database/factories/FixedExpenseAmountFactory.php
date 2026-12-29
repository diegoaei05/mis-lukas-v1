<?php

namespace Database\Factories;

use App\Models\FixedExpense;
use App\Models\FixedExpenseAmount;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FixedExpenseAmount>
 */
class FixedExpenseAmountFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'fixed_expense_id' => FixedExpense::factory(),
            'started_year' => null,
            'started_month' => null,
            'amount' => fake()->randomFloat(2, 1, 500),
        ];
    }
}
