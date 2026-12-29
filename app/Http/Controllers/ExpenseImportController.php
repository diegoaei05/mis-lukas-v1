<?php

namespace App\Http\Controllers;

use App\Actions\ImportExpenses;
use App\Actions\ReadExpenseCsv;
use App\Http\Requests\ImportExpensesRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class ExpenseImportController extends Controller
{
    /**
     * Save the new expenses in a CSV file. A file with any problem saves nothing.
     */
    public function store(ImportExpensesRequest $request, ReadExpenseCsv $readExpenseCsv, ImportExpenses $importExpenses): RedirectResponse
    {
        ['rows' => $rows, 'problems' => $problems] = $readExpenseCsv->handle($request->contents());

        if ($problems !== []) {
            throw ValidationException::withMessages(['file' => "Line {$problems[0]['line']}: {$problems[0]['message']}"]);
        }

        $year = $request->integer('year');
        $count = $importExpenses->handle($request->user(), $year, $rows);

        Inertia::flash('toast', ['type' => 'success', 'message' => trans_choice('{0} No new expenses to import.|{1} 1 expense imported.|[2,*] :count expenses imported.', $count)]);

        return to_route('expenses.index', ['year' => $year]);
    }
}
