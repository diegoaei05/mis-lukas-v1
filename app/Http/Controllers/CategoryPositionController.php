<?php

namespace App\Http\Controllers;

use App\Http\Requests\MoveRequest;
use App\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;

class CategoryPositionController extends Controller
{
    /**
     * Move a category up or down in the report.
     */
    public function update(MoveRequest $request, Category $category): RedirectResponse
    {
        Gate::authorize('update', $category);

        $category->move($request->direction());

        return to_route('categories.index', ['category' => $category->id]);
    }
}
