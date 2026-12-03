<?php

namespace App\Models;

use App\Enums\Currency;
use App\Enums\Month;
use Database\Factories\FixedExpenseFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int $expense_type_id
 * @property int $subcategory_id
 * @property string $name
 * @property Currency $currency
 * @property string $amount
 * @property int|null $ended_year
 * @property Month|null $ended_month
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'currency', 'amount'])]
class FixedExpense extends Model
{
    /** @use HasFactory<FixedExpenseFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'currency' => Currency::class,
            'amount' => 'decimal:2',
            'ended_year' => 'integer',
            'ended_month' => Month::class,
        ];
    }

    /**
     * Determine whether the usual amount still applies during a month.
     *
     * The stored month is the last one that applies.
     */
    public function appliesDuring(int $year, int $month): bool
    {
        if ($this->ended_year === null || $this->ended_month === null) {
            return true;
        }

        return $year < $this->ended_year || ($year === $this->ended_year && $month <= $this->ended_month->value);
    }

    /**
     * Resolve the amount counted for one month.
     *
     * A recorded payment wins. A month after the end, with no payment, counts as nothing.
     */
    public function amountDuring(int $year, int $month, ?FixedExpensePayment $payment): ?string
    {
        if ($payment !== null) {
            return (string) $payment->amount;
        }

        if (! $this->appliesDuring($year, $month)) {
            return null;
        }

        return (string) $this->amount;
    }

    /**
     * The status shown beside the expense.
     */
    public function statusLabel(): string
    {
        if ($this->ended_year === null || $this->ended_month === null) {
            return 'Active';
        }

        return 'Ended · '.$this->ended_month->name.' '.$this->ended_year;
    }

    /**
     * Get the user who owns the expense.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the expense type used as Tipo.
     */
    public function expenseType(): BelongsTo
    {
        return $this->belongsTo(ExpenseType::class);
    }

    /**
     * Get the subcategory the expense is filed under.
     */
    public function subcategory(): BelongsTo
    {
        return $this->belongsTo(Subcategory::class);
    }

    /**
     * Get the months this expense has been marked paid.
     */
    public function payments(): HasMany
    {
        return $this->hasMany(FixedExpensePayment::class);
    }
}
