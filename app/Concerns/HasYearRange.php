<?php

namespace App\Concerns;

use Illuminate\Support\Collection;

trait HasYearRange
{
    protected const int MIN_YEAR = 2000;

    protected const int MAX_YEAR = 2100;

    /**
     * Get the validation rules for a year the user submits.
     *
     * @return list<string>
     */
    protected function yearRules(): array
    {
        return ['required', 'integer', 'between:'.self::MIN_YEAR.','.self::MAX_YEAR];
    }

    protected function isYearInRange(int $year): bool
    {
        return $year >= self::MIN_YEAR && $year <= self::MAX_YEAR;
    }

    /**
     * Keep a requested year, or use the current one when it is out of range.
     */
    protected function yearOrCurrent(int $year): int
    {
        return $this->isYearInRange($year) ? $year : (int) now()->year;
    }

    /**
     * List the year buttons: the current year, the selected year and its neighbors, and every recorded year.
     *
     * @param  Collection<int, int>  $recordedYears
     * @return list<int>
     */
    protected function yearOptions(int $year, Collection $recordedYears): array
    {
        return array_values(collect([(int) now()->year, $year - 1, $year, $year + 1])
            ->merge($recordedYears)
            ->filter(fn (int $option): bool => $this->isYearInRange($option))
            ->unique()
            ->sort()
            ->all());
    }
}
