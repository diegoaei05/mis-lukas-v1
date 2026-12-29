<?php

namespace App\Actions;

use App\Enums\Currency;
use App\Enums\Month;
use Illuminate\Support\Str;

/**
 * Reads the expenses in a CSV file exported from the spreadsheet, and lists the rows it cannot use.
 *
 * @phpstan-type ExpenseRow array{month: Month, type: string, concept: string, category: string|null, subcategory: string|null, currency: Currency, amount: numeric-string}
 * @phpstan-type RowProblem array{line: int, message: string}
 */
class ReadExpenseCsv
{
    /**
     * The columns the file needs, in any order. Capital letters and accents do not matter.
     *
     * @var array<string, string>
     */
    private const array COLUMNS = [
        'mes' => 'Mes',
        'tipo' => 'Tipo',
        'concepto' => 'Concepto',
        'categoria' => 'Categoría',
        'subcategoria' => 'Subcategoría',
        'soles' => 'Soles',
        'dolares' => 'Dólares',
    ];

    private const int MAX_TYPE_LENGTH = 20;

    private const int MAX_TEXT_LENGTH = 255;

    /**
     * @return array{rows: list<ExpenseRow>, problems: list<RowProblem>}
     */
    public function handle(string $contents): array
    {
        $contents = $this->toUtf8($contents);
        $separator = $this->separator($contents);
        $lines = $this->lines($contents, $separator);
        $header = array_shift($lines);

        $positions = array_flip(array_map($this->normalize(...), $header['cells'] ?? []));
        $missing = array_diff_key(self::COLUMNS, $positions);

        if ($missing !== []) {
            return ['rows' => [], 'problems' => [[
                'line' => 1,
                'message' => __('The first line must name every column. Missing: :columns.', ['columns' => implode(', ', $missing)]),
            ]]];
        }

        $rows = [];
        $problems = [];

        foreach ($lines as ['line' => $line, 'cells' => $cells]) {
            $values = array_map(fn (string $column): string => $cells[$positions[$column]] ?? '', array_combine(array_keys(self::COLUMNS), array_keys(self::COLUMNS)));

            if (implode('', $values) === '') {
                continue;
            }

            $row = $this->row($values, $separator);

            if (is_string($row)) {
                $problems[] = ['line' => $line, 'message' => $row];
            } else {
                $rows[] = $row;
            }
        }

        if ($rows === [] && $problems === []) {
            $problems[] = ['line' => 1, 'message' => __('The file has no expenses.')];
        }

        return ['rows' => $rows, 'problems' => $problems];
    }

    /**
     * Read one row, or say what is wrong with it.
     *
     * @param  array<string, string>  $values
     * @return ExpenseRow|string
     */
    private function row(array $values, string $separator): array|string
    {
        $month = $this->month($values['mes']);

        if ($month === null) {
            return $values['mes'] === '' ? __('The month is missing.') : __('":value" is not a month.', ['value' => $values['mes']]);
        }

        if ($values['tipo'] === '') {
            return __('The type is missing.');
        }

        if (mb_strlen($values['tipo']) > self::MAX_TYPE_LENGTH) {
            return __('The type is longer than :max characters.', ['max' => self::MAX_TYPE_LENGTH]);
        }

        if ($values['concepto'] === '') {
            return __('The concept is missing.');
        }

        if (max(array_map(mb_strlen(...), [$values['concepto'], $values['categoria'], $values['subcategoria']])) > self::MAX_TEXT_LENGTH) {
            return __('The concept, category, or subcategory is longer than :max characters.', ['max' => self::MAX_TEXT_LENGTH]);
        }

        if ($values['categoria'] === '' && $values['subcategoria'] !== '') {
            return __('The subcategory ":name" has no category.', ['name' => $values['subcategoria']]);
        }

        $soles = $this->amount($values['soles'], $separator);
        $dollars = $this->amount($values['dolares'], $separator);

        if ($soles === false || $dollars === false) {
            return __('":value" is not a valid amount.', ['value' => $soles === false ? $values['soles'] : $values['dolares']]);
        }

        if ($soles !== null && $dollars !== null) {
            return __('The row has an amount in both Soles and Dólares.');
        }

        $amount = $soles ?? $dollars;

        if ($amount === null) {
            return __('The amount is missing.');
        }

        return [
            'month' => $month,
            'type' => $values['tipo'],
            'concept' => $values['concepto'],
            'category' => $values['categoria'] === '' ? null : $values['categoria'],
            'subcategory' => $values['subcategoria'] === '' ? null : $values['subcategoria'],
            'currency' => $soles === null ? Currency::Usd : Currency::Pen,
            'amount' => $amount,
        ];
    }

    private function month(string $name): ?Month
    {
        $name = $this->normalize($name);

        foreach (Month::cases() as $month) {
            if ($this->normalize($month->name) === $name) {
                return $month;
            }
        }

        return $name === 'setiembre' ? Month::Septiembre : null;
    }

    /**
     * Read an amount such as 47, 45,00, 1,828.00 or S/ 90.50. An empty cell, a dash, or a zero is no amount.
     *
     * A file separated by semicolons comes from a spreadsheet that writes 1.828,00, so there a lone 1.828 is a thousand.
     *
     * @return numeric-string|false|null
     */
    private function amount(string $value, string $separator): string|false|null
    {
        $value = (string) preg_replace('/^(S\/\.?|US\$|\$)|[\s\x{00A0}]/u', '', $value);

        if ($value === '' || $value === '-') {
            return null;
        }

        [$thousands, $decimal] = $separator === ';' ? ['.', ','] : [',', '.'];

        if (preg_match('/^\d{1,3}(\\'.$thousands.'\d{3})+(\\'.$decimal.'\d{1,2})?$/', $value) === 1) {
            $value = str_replace($thousands, '', $value);
        } elseif (preg_match('/^\d{1,3}(\\'.$decimal.'\d{3})+\\'.$thousands.'\d{1,2}$/', $value) === 1) {
            $value = str_replace($decimal, '', $value);
        }

        $value = str_replace(',', '.', $value);

        if (preg_match('/^\d{1,10}(\.\d{1,2})?$/', $value) !== 1 || ! is_numeric($value)) {
            return false;
        }

        $amount = bcadd($value, '0', 2);

        return $amount === '0.00' ? null : $amount;
    }

    /**
     * Excel can save a CSV file in the older Windows encoding, which breaks accents.
     */
    private function toUtf8(string $contents): string
    {
        if (! mb_check_encoding($contents, 'UTF-8')) {
            $contents = mb_convert_encoding($contents, 'UTF-8', 'Windows-1252');
        }

        return Str::chopStart($contents, "\u{FEFF}");
    }

    /**
     * Excel separates columns with semicolons where the comma is the decimal mark.
     */
    private function separator(string $contents): string
    {
        $header = Str::before($contents, "\n");

        return substr_count($header, ';') > substr_count($header, ',') ? ';' : ',';
    }

    /**
     * Split the file into trimmed cells, and keep the line where each row starts.
     *
     * @return list<array{line: int, cells: list<string>}>
     */
    private function lines(string $contents, string $separator): array
    {
        $stream = fopen('php://temp', 'r+');

        if ($stream === false) {
            return [];
        }

        fwrite($stream, str_replace(["\r\n", "\r"], "\n", $contents));
        rewind($stream);

        $lines = [];
        $line = 1;

        while (($cells = fgetcsv($stream, null, $separator, '"', '')) !== false) {
            $cells = array_map(fn (?string $cell): string => $cell ?? '', $cells);
            $lines[] = ['line' => $line, 'cells' => array_map(Str::trim(...), $cells)];
            $line += 1 + substr_count(implode('', $cells), "\n");
        }

        fclose($stream);

        return $lines;
    }

    private function normalize(string $value): string
    {
        return Str::lower(Str::ascii(Str::trim($value)));
    }
}
