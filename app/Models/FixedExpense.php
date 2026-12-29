<?php

namespace App\Models;

use App\Concerns\HasPosition;
use App\Enums\Currency;
use App\Enums\Month;
use Carbon\CarbonImmutable;
use Database\Factories\FixedExpenseFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $user_id
 * @property int $expense_type_id
 * @property int $subcategory_id
 * @property string $name
 * @property Currency $currency
 * @property numeric-string $amount
 * @property int|null $started_year
 * @property Month|null $started_month
 * @property int|null $ended_year
 * @property Month|null $ended_month
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['name', 'currency', 'amount', 'started_year', 'started_month', 'ended_year', 'ended_month'])]
class FixedExpense extends Model
{
    /** @use HasFactory<FixedExpenseFactory> */
    use HasFactory, HasPosition;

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
            'started_year' => 'integer',
            'started_month' => Month::class,
            'ended_year' => 'integer',
            'ended_month' => Month::class,
        ];
    }

    /**
     * Determine whether a month comes before the first month that applies.
     *
     * An expense with no start has always applied.
     */
    public function startsAfter(int $year, int $month): bool
    {
        if ($this->started_year === null || $this->started_month === null) {
            return false;
        }

        return [$year, $month] < [$this->started_year, $this->started_month->value];
    }

    /**
     * Determine whether a month comes after the last month that applies.
     */
    public function endedBefore(int $year, int $month): bool
    {
        if ($this->ended_year === null || $this->ended_month === null) {
            return false;
        }

        return [$year, $month] > [$this->ended_year, $this->ended_month->value];
    }

    /**
     * Determine whether the usual amount applies during a month.
     */
    public function appliesDuring(int $year, int $month): bool
    {
        return ! $this->startsAfter($year, $month) && ! $this->endedBefore($year, $month);
    }

    /**
     * Resolve the amount counted for one month.
     *
     * A recorded payment wins. A month outside the start and end, with no payment, counts as nothing.
     *
     * @return numeric-string|null
     */
    public function amountDuring(int $year, int $month, ?FixedExpensePayment $payment): ?string
    {
        if ($payment !== null) {
            return $payment->amount;
        }

        if (! $this->appliesDuring($year, $month)) {
            return null;
        }

        return $this->amount;
    }

    /**
     * The status shown beside the expense while looking at a month.
     */
    public function statusLabel(int $year, int $month): string
    {
        if ($this->startsAfter($year, $month)) {
            return 'Starts · '.$this->started_month?->name.' '.$this->started_year;
        }

        if ($this->ended_year === null || $this->ended_month === null) {
            return 'Active';
        }

        return 'Ended · '.$this->ended_month->name.' '.$this->ended_year;
    }

    /**
     * Get the user who owns the expense.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the expense type used as Tipo.
     *
     * @return BelongsTo<ExpenseType, $this>
     */
    public function expenseType(): BelongsTo
    {
        return $this->belongsTo(ExpenseType::class);
    }

    /**
     * Get the subcategory the expense is filed under.
     *
     * @return BelongsTo<Subcategory, $this>
     */
    public function subcategory(): BelongsTo
    {
        return $this->belongsTo(Subcategory::class);
    }

    /**
     * Get the months this expense has been marked paid.
     *
     * @return HasMany<FixedExpensePayment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(FixedExpensePayment::class);
    }

    /**
     * The user's fixed expenses in the same category.
     *
     * @return Builder<static>
     */
    protected function orderedGroup(): Builder
    {
        return static::query()
            ->where('user_id', $this->user_id)
            ->whereRelation('subcategory', 'category_id', '=', $this->subcategory->category_id);
    }
}
