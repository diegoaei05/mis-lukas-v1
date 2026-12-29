<?php

namespace App\Http\Controllers;

use App\Actions\ImportExpenses;
use App\Actions\ReadExpenseCsv;
use App\Http\Requests\ImportExpensesRequest;
use Illuminate\Http\JsonResponse;

class ExpenseImportPreviewController extends Controller
{
    /**
     * The most problems listed at once. A file with more is probably the wrong file.
     */
    private const int MAX_PROBLEMS = 50;

    /**
     * Show what importing a CSV file would save, without saving it.
     */
    public function store(ImportExpensesRequest $request, ReadExpenseCsv $readExpenseCsv, ImportExpenses $importExpenses): JsonResponse
    {
        ['rows' => $rows, 'problems' => $problems] = $readExpenseCsv->handle($request->contents());

        return response()->json([
            ...$importExpenses->preview($request->user(), $request->integer('year'), $rows),
            'problems' => array_slice($problems, 0, self::MAX_PROBLEMS),
            'problemCount' => count($problems),
        ]);
    }
}
