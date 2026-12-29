<?php

namespace App\Http\Controllers;

use App\Http\Requests\MoveRequest;
use App\Models\Category;
use App\Models\Subcategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;

class SubcategoryPositionController extends Controller
{
    /**
     * Move a subcategory up or down inside its category.
     */
    public function update(MoveRequest $request, Category $category, Subcategory $subcategory): RedirectResponse
    {
        Gate::authorize('update', $subcategory);

        $subcategory->move($request->direction());

        return to_route('categories.index', ['category' => $category->id]);
    }
}
