<?php

namespace App\Http\Requests;

use App\Models\Expense;
use Illuminate\Auth\Access\Response;
use Illuminate\Support\Facades\Gate;

class UpdateExpenseRequest extends StoreExpenseRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): Response
    {
        $expense = $this->route('expense');

        if (! $expense instanceof Expense) {
            return Response::denyAsNotFound();
        }

        return Gate::inspect('update', $expense);
    }

    /**
     * The error bag the form reads its messages from.
     */
    protected function errorBagName(): string
    {
        $expense = $this->route('expense');

        return 'updateExpense-'.($expense instanceof Expense ? $expense->id : 'unknown');
    }
}
