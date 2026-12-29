<?php

namespace App\Http\Requests;

use App\Concerns\HasYearRange;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ImportExpensesRequest extends FormRequest
{
    use HasYearRange;

    private const int MAX_KILOBYTES = 1024;

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'extensions:csv', 'max:'.self::MAX_KILOBYTES],
            'year' => $this->yearRules(),
        ];
    }

    /**
     * Say how to get a file the import can read.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'file.extensions' => __('Choose a CSV file. In Google Sheets, use File → Download → Comma-separated values.'),
            'file.max' => __('The file is larger than 1 MB.'),
        ];
    }

    /**
     * The text of the chosen file.
     */
    public function contents(): string
    {
        return (string) $this->file('file')->getContent();
    }
}
