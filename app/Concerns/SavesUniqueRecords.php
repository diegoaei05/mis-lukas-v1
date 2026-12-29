<?php

namespace App\Concerns;

use Closure;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

trait SavesUniqueRecords
{
    /**
     * The field and message to show when the record already exists.
     *
     * @return array<string, string>
     */
    abstract protected function duplicateError(): array;

    /**
     * Save a record, and report a duplicate as a validation error.
     *
     * Two requests at the same moment can both pass validation. The unique index then refuses the second one.
     *
     * @template TResult
     *
     * @param  Closure(): TResult  $save
     * @return TResult
     */
    public function saveUnique(Closure $save): mixed
    {
        try {
            return DB::transaction($save);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages($this->duplicateError())->errorBag($this->errorBag);
        }
    }
}
