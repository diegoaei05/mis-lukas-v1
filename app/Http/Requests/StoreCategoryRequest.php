<?php

namespace App\Http\Requests;

use App\Concerns\SavesUniqueRecords;
use App\Enums\CategoryColor;
use App\Models\Category;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCategoryRequest extends FormRequest
{
    use SavesUniqueRecords;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $this->errorBag = 'createCategory';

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
        return [
            'name' => [
                'required',
                'string',
                'max:255',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! is_string($value) || $value === '') {
                        return;
                    }

                    $taken = Category::query()
                        ->where('user_id', $this->user()->id)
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
