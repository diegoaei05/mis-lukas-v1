<?php

namespace App\Http\Controllers;

use App\Http\Requests\MoveRequest;
use App\Models\FixedExpense;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;

class FixedExpensePositionController extends Controller
{
    /**
     * Move a fixed expense up or down inside its category.
     */
    public function update(MoveRequest $request, FixedExpense $fixedExpense): RedirectResponse
    {
        Gate::authorize('update', $fixedExpense);

        $fixedExpense->move($request->direction());

        return back();
    }
}
