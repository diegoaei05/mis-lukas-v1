<?php

namespace App\Http\Controllers;

use App\Http\Requests\DestroyFixedExpensePaymentRequest;
use App\Http\Requests\StoreFixedExpensePaymentRequest;
use App\Models\FixedExpense;
use App\Models\FixedExpensePayment;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class FixedExpensePaymentController extends Controller
{
    /**
     * Mark a fixed expense paid for one month.
     */
    public function store(StoreFixedExpensePaymentRequest $request, FixedExpense $fixedExpense): RedirectResponse
    {
        $request->saveUnique(fn (): FixedExpensePayment => $fixedExpense->payments()->create($request->safe()->only(['year', 'month', 'amount'])));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Fixed expense marked paid.')]);

        return to_route('fixed-expenses.index', [
            'month' => $request->integer('month'),
            'year' => $request->integer('year'),
        ]);
    }

    /**
     * Clear the paid mark for one month. The expense remains.
     */
    public function destroy(DestroyFixedExpensePaymentRequest $request, FixedExpense $fixedExpense): RedirectResponse
    {
        $deleted = $fixedExpense->payments()
            ->where('year', $request->integer('year'))
            ->where('month', $request->integer('month'))
            ->delete();

        abort_unless($deleted === 1, 404);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Paid mark cleared.')]);

        return to_route('fixed-expenses.index', [
            'month' => $request->integer('month'),
            'year' => $request->integer('year'),
        ]);
    }
}
