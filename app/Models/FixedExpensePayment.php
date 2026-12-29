<?php

namespace App\Models;

use App\Enums\Month;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $fixed_expense_id
 * @property int $year
 * @property Month $month
 * @property numeric-string $amount
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['year', 'month', 'amount'])]
class FixedExpensePayment extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'month' => Month::class,
            'amount' => 'decimal:2',
        ];
    }

    /**
     * Get the expense this payment belongs to.
     *
     * @return BelongsTo<FixedExpense, $this>
     */
    public function fixedExpense(): BelongsTo
    {
        return $this->belongsTo(FixedExpense::class);
    }
}
