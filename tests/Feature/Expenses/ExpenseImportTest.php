<?php

use App\Enums\Currency;
use App\Enums\Month;
use App\Models\Category;
use App\Models\Expense;
use App\Models\ExpenseType;
use App\Models\Subcategory;
use App\Models\User;
use Illuminate\Http\UploadedFile;

const CSV_HEADER = "Mes,Tipo,Concepto,Categoría,Subcategoría,Soles,Dólares\n";

function csvFile(string $rows, string $header = CSV_HEADER, string $name = 'gastos.csv'): UploadedFile
{
    return UploadedFile::fake()->createWithContent($name, $header.$rows);
}

test('importing a file saves its expenses and creates the missing names', function () {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create(['name' => 'Comida']);
    $menus = Subcategory::factory()->for($category)->create(['name' => 'Menús']);
    $cash = ExpenseType::factory()->for($user)->create(['acronym' => 'EF']);

    $this->actingAs($user)
        ->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile("Enero,ef, Menu del día ,comida,Menus,27,\nFebrero,IB,Hotel,Otros,Viajes,,351.82\nMarzo,EF,Propina,,,5.5,\n")])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('expenses.index', ['year' => 2026]));

    [$menu, $hotel, $tip] = $user->expenses()->with(['expenseType', 'category', 'subcategory'])->orderBy('id')->get();

    expect($user->expenses()->count())->toBe(3)
        ->and($menu->only(['month', 'year', 'concept', 'currency', 'amount', 'expense_type_id', 'category_id', 'subcategory_id']))->toBe([
            'month' => Month::Enero,
            'year' => 2026,
            'concept' => 'Menu del día',
            'currency' => Currency::Pen,
            'amount' => '27.00',
            'expense_type_id' => $cash->id,
            'category_id' => $category->id,
            'subcategory_id' => $menus->id,
        ])
        ->and($hotel->currency)->toBe(Currency::Usd)
        ->and($hotel->amount)->toBe('351.82')
        ->and($hotel->expenseType->acronym)->toBe('IB')
        ->and($hotel->category->name)->toBe('Otros')
        ->and($hotel->subcategory->name)->toBe('Viajes')
        ->and($hotel->subcategory->category_id)->toBe($hotel->category_id)
        ->and($tip->category_id)->toBeNull()
        ->and($user->categories()->count())->toBe(2)
        ->and($user->expenseTypes()->count())->toBe(2);
});

test('the preview describes the import and saves nothing', function () {
    $user = User::factory()->create();
    Category::factory()->for($user)->create(['name' => 'Comida']);

    $this->actingAs($user)
        ->postJson(route('expenses.import.preview.store'), ['year' => 2026, 'file' => csvFile("Enero,EF,Menu,Comida,Menus,27,\nEnero,EF,Cena,Comida,Menus,20.50,\nEnero,EF,Hotel,Viajes,,,100\n")])
        ->assertOk()
        ->assertExactJson([
            'total' => 3,
            'new' => 3,
            'saved' => 0,
            'soles' => '47.50',
            'dollars' => '100.00',
            'newTypes' => ['EF'],
            'newCategories' => ['Viajes'],
            'newSubcategories' => ['Comida → Menus'],
            'problems' => [],
            'problemCount' => 0,
        ]);

    expect($user->expenses()->count())->toBe(0)
        ->and($user->categories()->count())->toBe(1)
        ->and($user->expenseTypes()->count())->toBe(0);
});

test('importing the same file twice saves its rows once, including the repeated ones', function () {
    $user = User::factory()->create();
    $rows = str_repeat("Enero,EF,Menu,Comida,Menus,27,\n", 3);
    $this->actingAs($user);

    $this->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile($rows)]);
    $this->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile($rows)])->assertSessionHasNoErrors();

    expect($user->expenses()->count())->toBe(3);
});

test('only the rows that are not saved yet are new', function () {
    $user = User::factory()->create();
    $this->actingAs($user);
    $this->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile(str_repeat("Enero,EF,Menu,Comida,Menus,27,\n", 2))]);

    $file = fn (): UploadedFile => csvFile(str_repeat("Enero,EF,Menu,Comida,Menus,27,\n", 3)."Febrero,EF,Menu,Comida,Menus,27,\n");

    $this->postJson(route('expenses.import.preview.store'), ['year' => 2026, 'file' => $file()])
        ->assertJson(['total' => 4, 'new' => 2, 'saved' => 2]);
    $this->postJson(route('expenses.import.preview.store'), ['year' => 2025, 'file' => $file()])
        ->assertJson(['new' => 4, 'saved' => 0]);
});

test('a concept that differs only by an accent is a different expense', function () {
    $user = User::factory()->create();
    $this->actingAs($user);
    $this->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile("Enero,EF,Papa,Comida,Menus,27,\n")]);

    $this->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile("Enero,EF,Papá,Comida,Menus,27,\n")]);

    expect($user->expenses()->count())->toBe(2);
});

test('the expenses and names of another user are not used', function () {
    $someoneElse = User::factory()->create();
    $user = User::factory()->create();
    $rows = "Enero,EF,Menu,Comida,Menus,27,\n";
    $this->actingAs($someoneElse)->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile($rows)]);

    $this->actingAs($user)->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile($rows)]);

    $expense = $user->expenses()->with(['expenseType', 'category'])->sole();

    expect($expense->expenseType->user_id)->toBe($user->id)
        ->and($expense->category->user_id)->toBe($user->id)
        ->and($someoneElse->expenses()->count())->toBe(1);
});

test('a row with a mistake is listed by line, and nothing is saved', function (string $row, string $message) {
    $user = User::factory()->create();
    $rows = "Enero,EF,Menu,Comida,Menus,27,\n\n{$row}\n";

    $this->actingAs($user)
        ->postJson(route('expenses.import.preview.store'), ['year' => 2026, 'file' => csvFile($rows)])
        ->assertOk()
        ->assertJsonPath('problems', [['line' => 4, 'message' => $message]]);

    $this->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile($rows)])
        ->assertInvalid(['file' => "Line 4: {$message}"]);

    $this->assertDatabaseEmpty('expenses');
    $this->assertDatabaseEmpty('categories');
})->with([
    'unknown month' => ['Janero,EF,Menu,Comida,Menus,27,', '"Janero" is not a month.'],
    'no month' => [',EF,Menu,Comida,Menus,27,', 'The month is missing.'],
    'no type' => ['Enero,,Menu,Comida,Menus,27,', 'The type is missing.'],
    'no concept' => ['Enero,EF,,Comida,Menus,27,', 'The concept is missing.'],
    'no amount' => ['Enero,EF,Menu,Comida,Menus,,', 'The amount is missing.'],
    'both currencies' => ['Enero,EF,Menu,Comida,Menus,27,8', 'The row has an amount in both Soles and Dólares.'],
    'text as an amount' => ['Enero,EF,Menu,Comida,Menus,veinte,', '"veinte" is not a valid amount.'],
    'negative amount' => ['Enero,EF,Menu,Comida,Menus,-27,', '"-27" is not a valid amount.'],
    'three decimals' => ['Enero,EF,Menu,Comida,Menus,27.125,', '"27.125" is not a valid amount.'],
    'subcategory without a category' => ['Enero,EF,Menu,,Menus,27,', 'The subcategory "Menus" has no category.'],
]);

test('amounts are read the way spreadsheets write them', function (string $cell, string $amount) {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile("Enero,EF,Menu,Comida,Menus,{$cell},\n")])
        ->assertSessionHasNoErrors();

    expect($user->expenses()->sole()->amount)->toBe($amount);
})->with([
    'decimal comma' => ['"45,00"', '45.00'],
    'thousands' => ['"1,828"', '1828.00'],
    'thousands with decimals' => ['"1,828.50"', '1828.50'],
    'thousands with a decimal comma' => ['"1.828,50"', '1828.50'],
    'currency sign' => ['S/ 90.5', '90.50'],
]);

test('a file saved by Excel with semicolons and the Windows encoding is read', function () {
    $user = User::factory()->create();
    $contents = mb_convert_encoding("Mes;Tipo;Concepto;Categoría;Subcategoría;Soles;Dólares\r\nSetiembre;EF;Baño;Vivienda;Cosas para el hogar;1.828,50;\r\n", 'Windows-1252', 'UTF-8');

    $this->actingAs($user)
        ->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile($contents, header: '')])
        ->assertSessionHasNoErrors();

    $expense = $user->expenses()->sole();

    expect($expense->concept)->toBe('Baño')
        ->and($expense->month)->toBe(Month::Septiembre)
        ->and($expense->amount)->toBe('1828.50');
});

test('columns can be in any order and start with a byte order mark', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile("27,,Menu,Enero,EF,Comida,Menus,ok\n", header: "\u{FEFF}SOLES,Dolares,Concepto,Mes,Tipo,Categoria,Subcategoria,Notas\n")])
        ->assertSessionHasNoErrors();

    expect($user->expenses()->sole()->concept)->toBe('Menu');
});

test('a file without the columns or without rows is explained', function (string $header, string $message) {
    $this->actingAs(User::factory()->create())
        ->postJson(route('expenses.import.preview.store'), ['year' => 2026, 'file' => csvFile('', header: $header)])
        ->assertJsonPath('problems.0.message', $message);
})->with([
    'missing columns' => ["Mes,Tipo,Concepto,Soles\n", 'The first line must name every column. Missing: Categoría, Subcategoría, Dólares.'],
    'only the header' => [CSV_HEADER, 'The file has no expenses.'],
]);

test('the file and the year are checked', function (array $input, string $field) {
    $this->actingAs(User::factory()->create())
        ->post(route('expenses.import.store'), ['year' => 2026, 'file' => csvFile("Enero,EF,Menu,Comida,Menus,27,\n"), ...$input])
        ->assertInvalid($field);

    $this->assertDatabaseEmpty('expenses');
})->with([
    'no file' => [['file' => null], 'file'],
    'an Excel file' => [fn () => ['file' => csvFile('', name: 'gastos.xlsx')], 'file'],
    'a file over 1 MB' => [fn () => ['file' => UploadedFile::fake()->create('gastos.csv', 1025)], 'file'],
    'a year out of range' => [['year' => 1999], 'year'],
]);

test('guests cannot import', function (string $route) {
    $this->post(route($route), ['year' => 2026, 'file' => csvFile("Enero,EF,Menu,Comida,Menus,27,\n")])
        ->assertRedirect(route('login'));

    expect(Expense::query()->count())->toBe(0);
})->with(['expenses.import.store', 'expenses.import.preview.store']);
