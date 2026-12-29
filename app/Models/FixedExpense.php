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
use Illuminate\Support\Facades\DB;

/**
 * @property int $id
 * @property int $user_id
 * @property int $expense_type_id
 * @property int $subcategory_id
 * @property string $name
 * @property Currency $currency
 * @property int|null $ended_year
 * @property Month|null $ended_month
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['name', 'currency', 'ended_year', 'ended_month'])]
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
            'ended_year' => 'integer',
            'ended_month' => Month::class,
        ];
    }

    /**
     * Determine whether a month comes before the first amount starts.
     */
    public function startsAfter(int $year, int $month): bool
    {
        return $this->latestAmount($year, $month) === null;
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
     * Determine whether the expense is paused during a month.
     */
    public function pausedDuring(int $year, int $month): bool
    {
        $latest = $this->latestAmount($year, $month);

        return $latest !== null && $latest->amount === null && ! $this->endedBefore($year, $month);
    }

    /**
     * The amount expected for one month, before looking at payments.
     *
     * A month before the start, after the end, or in a pause has none.
     *
     * @return numeric-string|null
     */
    public function usualAmountDuring(int $year, int $month): ?string
    {
        if ($this->endedBefore($year, $month)) {
            return null;
        }

        return $this->latestAmount($year, $month)?->amount;
    }

    /**
     * Resolve the amount counted for one month. A recorded payment wins over the usual amount.
     *
     * @return numeric-string|null
     */
    public function amountDuring(int $year, int $month, ?FixedExpensePayment $payment): ?string
    {
        return $payment === null ? $this->usualAmountDuring($year, $month) : $payment->amount;
    }

    /**
     * The status shown beside the expense while looking at a month.
     */
    public function statusLabel(int $year, int $month): string
    {
        if ($this->startsAfter($year, $month)) {
            $first = $this->amounts->first();

            return __('Starts · :month :year', ['month' => $first?->started_month?->label(), 'year' => $first?->started_year]);
        }

        if ($this->pausedDuring($year, $month)) {
            return __('Paused');
        }

        if ($this->ended_year === null || $this->ended_month === null) {
            return __('Active');
        }

        return __('Ended · :month :year', ['month' => $this->ended_month->label(), 'year' => $this->ended_year]);
    }

    /**
     * Replace every amount of this expense.
     *
     * The expense is locked first, so that two forms saved at the same moment cannot mix their amounts.
     *
     * @param  list<array{amount: string|null, started_year: int|null, started_month: int|null}>  $amounts
     */
    public function replaceAmounts(array $amounts): void
    {
        DB::transaction(function () use ($amounts): void {
            static::query()->whereKey($this->id)->lockForUpdate()->first();

            $this->amounts()->delete();
            $this->amounts()->createMany($amounts);
        });

        $this->unsetRelation('amounts');
    }

    /**
     * The last amount that has started by a month.
     */
    private function latestAmount(int $year, int $month): ?FixedExpenseAmount
    {
        return $this->amounts->last(fn (FixedExpenseAmount $amount): bool => $amount->hasStartedBy($year, $month));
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
     * Get the amounts of this expense, from the earliest start to the latest.
     *
     * @return HasMany<FixedExpenseAmount, $this>
     */
    public function amounts(): HasMany
    {
        return $this->hasMany(FixedExpenseAmount::class)->orderBy('started_year')->orderBy('started_month');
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
