<?php

namespace App\Http\Requests;

use App\Concerns\SavesUniqueRecords;
use App\Enums\CategoryColor;
use App\Models\Category;
use Closure;
use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class UpdateCategoryRequest extends FormRequest
{
    use SavesUniqueRecords;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): Response
    {
        $category = $this->route('category');

        if (! $category instanceof Category) {
            return Response::denyAsNotFound();
        }

        return Gate::inspect('update', $category);
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $category = $this->route('category');

        $this->errorBag = 'updateCategory-'.($category instanceof Category ? $category->id : 'unknown');

        $name = $this->input('name');

        if (is_string($name)) {
            $this->merge([
                'name' => trim($name),
            ]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $category = $this->route('category');
        $categoryId = $category instanceof Category ? $category->id : null;

        return [
            'name' => [
                'required',
                'string',
                'max:255',
                function (string $attribute, mixed $value, Closure $fail) use ($categoryId): void {
                    if (! is_string($value) || $value === '' || $categoryId === null) {
                        return;
                    }

                    $taken = Category::query()
                        ->where('user_id', $this->user()->id)
                        ->whereKeyNot($categoryId)
                        ->whereRaw('LOWER(name) = ?', [mb_strtolower($value)])
                        ->exists();

                    if ($taken) {
                        $fail($this->duplicateError()[$attribute]);
                    }
                },
            ],
            'color' => ['required', Rule::enum(CategoryColor::class)],
        ];
    }

    /**
     * The field and message to show when the record already exists.
     *
     * @return array{name: string}
     */
    protected function duplicateError(): array
    {
        return ['name' => __('You already have a category with this name.')];
    }
}
