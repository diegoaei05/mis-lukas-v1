<?php

namespace App\Concerns;

use App\Enums\MoveDirection;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/**
 * @property int|null $position
 */
trait HasPosition
{
    /**
     * The records this one is ordered among, itself included.
     *
     * @return Builder<static>
     */
    abstract protected function orderedGroup(): Builder;

    /**
     * Sort by the order the user chose. A record that was never moved comes last, by name.
     *
     * @param  Builder<static>  $query
     */
    #[Scope]
    protected function inOrder(Builder $query): void
    {
        $query->orderByRaw('position is null')->orderBy('position')->orderBy('name');
    }

    /**
     * Swap places with the record above or below. The first and last records stay where they are.
     */
    public function move(MoveDirection $direction): void
    {
        DB::transaction(function () use ($direction): void {
            $ids = $this->orderedGroup()->inOrder()->lockForUpdate()->pluck('id')->values()->all();
            $from = array_find_key($ids, fn (mixed $id): bool => $id === $this->id);

            if ($from === null) {
                return;
            }

            $to = $direction === MoveDirection::Up ? $from - 1 : $from + 1;

            if (! isset($ids[$to])) {
                return;
            }

            [$ids[$from], $ids[$to]] = [$ids[$to], $ids[$from]];

            foreach ($ids as $index => $id) {
                static::query()->whereKey($id)->update(['position' => $index + 1]);
            }
        });
    }
}
