<?php

namespace Database\Factories;

use App\Enums\Currency;
use App\Models\ExpenseType;
use App\Models\FixedExpense;
use App\Models\FixedExpenseAmount;
use App\Models\Subcategory;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FixedExpense>
 */
class FixedExpenseFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'expense_type_id' => ExpenseType::factory(),
            'subcategory_id' => Subcategory::factory(),
            'name' => fake()->unique()->words(2, true),
            'currency' => Currency::Pen,
        ];
    }

    /**
     * Give the expense an amount when the test did not choose one.
     */
    public function configure(): static
    {
        return $this->afterCreating(function (FixedExpense $fixedExpense): void {
            if ($fixedExpense->amounts()->doesntExist()) {
                FixedExpenseAmount::factory()->for($fixedExpense)->create();
            }
        });
    }

    /**
     * Add an amount that applies from a month on. No amount is a pause, and no month means always.
     */
    public function withAmount(?string $amount, ?int $year = null, ?int $month = null): static
    {
        return $this->has(FixedExpenseAmount::factory()->state([
            'amount' => $amount,
            'started_year' => $year,
            'started_month' => $month,
        ]), 'amounts');
    }
}
