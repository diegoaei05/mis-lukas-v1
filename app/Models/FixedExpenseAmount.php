<?php

namespace App\Models;

use App\Enums\Month;
use Carbon\CarbonImmutable;
use Database\Factories\FixedExpenseAmountFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * What a fixed expense costs from one month on, until the next amount starts.
 *
 * An empty start means the amount has always applied. An empty amount means the expense is paused.
 *
 * @property int $id
 * @property int $fixed_expense_id
 * @property int|null $started_year
 * @property Month|null $started_month
 * @property numeric-string|null $amount
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['started_year', 'started_month', 'amount'])]
class FixedExpenseAmount extends Model
{
    /** @use HasFactory<FixedExpenseAmountFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'started_year' => 'integer',
            'started_month' => Month::class,
            'amount' => 'decimal:2',
        ];
    }

    /**
     * Determine whether this amount has started by a month.
     */
    public function hasStartedBy(int $year, int $month): bool
    {
        if ($this->started_year === null || $this->started_month === null) {
            return true;
        }

        return [$this->started_year, $this->started_month->value] <= [$year, $month];
    }

    /**
     * Get the expense this amount belongs to.
     *
     * @return BelongsTo<FixedExpense, $this>
     */
    public function fixedExpense(): BelongsTo
    {
        return $this->belongsTo(FixedExpense::class);
    }
}
