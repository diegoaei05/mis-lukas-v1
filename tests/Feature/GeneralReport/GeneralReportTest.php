<?php

use App\Models\Category;
use App\Models\Expense;
use App\Models\ExpenseType;
use App\Models\FixedExpense;
use App\Models\Subcategory;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * @return array{user: User, category: Category, subcategory: Subcategory, expenseType: ExpenseType}
 */
function reportBillContext(): array
{
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create(['name' => 'Vivienda', 'position' => 1]);
    $subcategory = Subcategory::factory()->for($category)->create(['name' => 'Renta']);
    $expenseType = ExpenseType::factory()->for($user)->create([
        'acronym' => 'EF',
        'description' => 'Efectivo',
    ]);

    return compact('user', 'category', 'subcategory', 'expenseType');
}

test('the bottom total adds fixed expenses and variable expenses for each month', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = reportBillContext();

    FixedExpense::factory()->for($user)->for($expenseType)->for($subcategory)->withAmount('100.00')->create([
        'name' => 'Renta',
        'currency' => 'pen',
    ]);
    FixedExpense::factory()->for($user)->for($expenseType)->for($subcategory)->withAmount('20.00')->create([
        'name' => 'Cursor',
        'currency' => 'usd',
    ]);
    Expense::factory()->for($user)->for($expenseType)->for($subcategory)->create([
        'month' => 1,
        'year' => 2026,
        'concept' => 'Mercado',
        'currency' => 'pen',
        'amount' => '15.50',
    ]);
    Expense::factory()->for($user)->for($expenseType)->for($subcategory)->create([
        'month' => 2,
        'year' => 2026,
        'concept' => 'Taxi',
        'currency' => 'usd',
        'amount' => '4.00',
    ]);

    $this->actingAs($user)
        ->get(route('general-report.index', ['year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('combinedTotals.0.soles', '115.50')
            ->where('combinedTotals.0.dollars', '20.00')
            ->where('combinedTotals.1.soles', '100.00')
            ->where('combinedTotals.1.dollars', '24.00')
            ->where('combinedTotals.2.soles', '100.00')
            ->where('combinedTotals.2.dollars', '20.00'),
        );
});

test('a month after an expense ends is a dash unless it was already paid', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = reportBillContext();
    $expense = FixedExpense::factory()->for($user)->for($expenseType)->for($subcategory)->withAmount('100.00')->create([
        'name' => 'Renta',
        'currency' => 'pen',
        'ended_year' => 2026,
        'ended_month' => 6,
    ]);
    $expense->payments()->create([
        'year' => 2026,
        'month' => 8,
        'amount' => '80.00',
    ]);

    $this->actingAs($user)
        ->get(route('general-report.index', ['year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('groups.0.expenses.0.months.5.soles', '100.00')
            ->where('groups.0.expenses.0.months.5.dashSoles', false)
            ->where('groups.0.expenses.0.months.6.soles', null)
            ->where('groups.0.expenses.0.months.6.dashSoles', true)
            ->where('groups.0.expenses.0.months.6.dashDollars', false)
            ->where('groups.0.expenses.0.months.7.soles', '80.00')
            ->where('groups.0.expenses.0.months.7.dashSoles', false)
            ->where('groups.0.expenses.0.months.7.paid', true)
            ->where('groups.0.totals.5.soles', '100.00')
            ->where('groups.0.totals.6.soles', null)
            ->where('totals.6.soles', null)
            ->where('combinedTotals.6.soles', null)
            ->where('combinedTotals.7.soles', '80.00'),
        );
});

test('guests are redirected to the login page', function () {
    $this->get(route('general-report.index'))
        ->assertRedirect(route('login'));
});

test('unverified users are redirected to the email verification prompt', function () {
    $user = User::factory()->unverified()->create();

    $this->actingAs($user)
        ->get(route('general-report.index'))
        ->assertRedirect(route('verification.notice'));
});

test('the report opens on the current year', function () {
    $this->travelTo('2026-03-15');
    ['user' => $user] = reportBillContext();

    $this->actingAs($user)
        ->get(route('general-report.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('general-report/index')
            ->where('year', 2026)
            ->has('months', 12),
        );
});

test('the year buttons include the neighbors and every year with an expense', function () {
    $this->travelTo('2026-03-15');
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = reportBillContext();

    Expense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'year' => 2022,
        'month' => 1,
    ]);

    $this->actingAs($user)
        ->get(route('general-report.index', ['year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('years', [2022, 2025, 2026, 2027]),
        );
});

test('a year outside the allowed range falls back to the current year', function () {
    $this->travelTo('2026-03-15');
    ['user' => $user] = reportBillContext();

    $this->actingAs($user)
        ->get(route('general-report.index', ['year' => 1999]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('year', 2026));
});

test('the report groups fixed expenses by category and totals each month', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = reportBillContext();
    $cursor = Subcategory::factory()->for($category)->create(['name' => 'Cursor']);
    $salud = Category::factory()->for($user)->create(['name' => 'Salud']);
    $clinic = Subcategory::factory()->for($salud)->create(['name' => 'San Pablo']);

    $renta = FixedExpense::factory()->for($user)->for($expenseType)->for($subcategory)->withAmount('1600.00')->create([
        'name' => 'Renta',
        'position' => 1,
        'currency' => 'pen',
    ]);
    FixedExpense::factory()->for($user)->for($expenseType)->for($cursor)->withAmount('20.00')->create([
        'name' => 'Cursor',
        'currency' => 'usd',
    ]);
    $sanPablo = FixedExpense::factory()->for($user)->for($expenseType)->for($clinic)->withAmount('183.35')->create([
        'name' => 'San Pablo',
        'currency' => 'pen',
    ]);

    $renta->payments()->create([
        'year' => 2026,
        'month' => 2,
        'amount' => '1700.00',
    ]);
    $sanPablo->payments()->create([
        'year' => 2026,
        'month' => 1,
        'amount' => '183.35',
    ]);

    $someoneElse = User::factory()->create();
    $hiddenCategory = Category::factory()->for($someoneElse)->create(['name' => 'Otros']);
    $hiddenSubcategory = Subcategory::factory()->for($hiddenCategory)->create();
    $hiddenType = ExpenseType::factory()->for($someoneElse)->create();
    FixedExpense::factory()->for($someoneElse)->for($hiddenType)->for($hiddenSubcategory)->create([
        'name' => 'Secreto',
    ]);

    $this->actingAs($user)
        ->get(route('general-report.index', ['year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('groups', 2)
            ->where('groups.0.category', 'Vivienda')
            ->where('groups.0.expenses.0.name', 'Renta')
            ->where('groups.0.expenses.0.months.0.soles', '1600.00')
            ->where('groups.0.expenses.0.months.0.paid', false)
            ->where('groups.0.expenses.0.months.0.changed', false)
            ->where('groups.0.expenses.0.months.1.soles', '1700.00')
            ->where('groups.0.expenses.0.months.1.paid', true)
            ->where('groups.0.expenses.0.months.1.changed', true)
            ->where('groups.0.expenses.1.name', 'Cursor')
            ->where('groups.0.expenses.1.months.1.dollars', '20.00')
            ->where('groups.0.expenses.1.months.1.paid', false)
            ->where('groups.0.expenses.1.months.1.changed', false)
            ->where('groups.0.totals.0.soles', '1600.00')
            ->where('groups.0.totals.0.dollars', '20.00')
            ->where('groups.0.totals.1.soles', '1700.00')
            ->where('groups.0.totals.1.dollars', '20.00')
            ->where('groups.1.category', 'Salud')
            ->where('groups.1.expenses.0.name', 'San Pablo')
            ->where('groups.1.expenses.0.months.0.soles', '183.35')
            ->where('groups.1.expenses.0.months.0.dollars', null)
            ->where('groups.1.expenses.0.months.0.paid', true)
            ->where('groups.1.expenses.0.months.0.changed', false)
            ->where('groups.1.expenses.0.months.1.paid', false)
            ->where('groups.1.totals.0.soles', '183.35')
            ->where('groups.1.totals.0.dollars', null)
            ->where('totals.0.soles', '1783.35')
            ->where('totals.0.dollars', '20.00')
            ->where('totals.1.soles', '1883.35')
            ->where('totals.1.dollars', '20.00')
            ->missing('groups.2'),
        );
});

test('purchases without a subcategory stay in the variable totals', function () {
    ['user' => $user, 'category' => $vivienda, 'expenseType' => $expenseType] = reportBillContext();
    $luz = Subcategory::factory()->for($vivienda)->create(['name' => 'Luz', 'position' => 1]);

    Expense::factory()->for($user)->for($expenseType)->for($luz)->create([
        'month' => 1,
        'year' => 2026,
        'concept' => 'Recibo',
        'currency' => 'pen',
        'amount' => '10.00',
    ]);
    Expense::factory()->for($user)->for($expenseType)->create([
        'category_id' => $vivienda->id,
        'subcategory_id' => null,
        'month' => 1,
        'year' => 2026,
        'concept' => 'Sin fila',
        'currency' => 'pen',
        'amount' => '7.00',
    ]);
    Expense::factory()->for($user)->for($expenseType)->create([
        'category_id' => null,
        'subcategory_id' => null,
        'month' => 1,
        'year' => 2026,
        'concept' => 'Testing',
        'currency' => 'pen',
        'amount' => '48.00',
    ]);
    Expense::factory()->for($user)->for($expenseType)->create([
        'category_id' => null,
        'subcategory_id' => null,
        'month' => 2,
        'year' => 2026,
        'concept' => 'Testing 12',
        'currency' => 'pen',
        'amount' => '49.00',
    ]);
    Expense::factory()->for($user)->for($expenseType)->create([
        'category_id' => null,
        'subcategory_id' => null,
        'month' => 1,
        'year' => 2025,
        'concept' => 'Old',
        'currency' => 'pen',
        'amount' => '3.00',
    ]);

    $someoneElse = User::factory()->create();
    $hiddenType = ExpenseType::factory()->for($someoneElse)->create();
    Expense::factory()->for($someoneElse)->for($hiddenType)->create([
        'category_id' => null,
        'subcategory_id' => null,
        'month' => 1,
        'year' => 2026,
        'concept' => 'Secreto',
        'currency' => 'pen',
        'amount' => '99.00',
    ]);

    $this->actingAs($user)
        ->get(route('general-report.index', ['year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('variableGroups.0.category', 'Vivienda')
            ->where('variableGroups.0.subcategories.0.name', 'Luz')
            ->where('variableGroups.0.subcategories.0.months.0.soles', '10.00')
            ->where('variableGroups.0.subcategories.1.name', 'Renta')
            ->where('variableGroups.0.subcategories.2.name', 'Sin subcategoría')
            ->where('variableGroups.0.subcategories.2.months.0.soles', '7.00')
            ->where('variableGroups.0.totals.0.soles', '17.00')
            ->where('variableGroups.1.category', 'Sin categoría')
            ->where('variableGroups.1.color', null)
            ->where('variableGroups.1.subcategories.0.name', 'Sin subcategoría')
            ->where('variableGroups.1.subcategories.0.months.0.soles', '48.00')
            ->where('variableGroups.1.subcategories.0.months.1.soles', '49.00')
            ->where('variableGroups.1.totals.0.soles', '48.00')
            ->where('variableTotals.0.soles', '65.00')
            ->where('variableTotals.1.soles', '49.00')
            ->where('combinedTotals.0.soles', '65.00')
            ->missing('variableGroups.2'),
        );
});

test('variable expenses are summed under each subcategory in the stored order', function () {
    ['user' => $user, 'category' => $vivienda, 'expenseType' => $expenseType] = reportBillContext();
    $luz = Subcategory::factory()->for($vivienda)->create(['name' => 'Luz', 'position' => 1]);
    $agua = Subcategory::factory()->for($vivienda)->create(['name' => 'Agua', 'position' => 2]);
    $comida = Category::factory()->for($user)->create(['name' => 'Comida']);
    $restaurants = Subcategory::factory()->for($comida)->create(['name' => 'Restaurantes/bares']);

    Expense::factory()->for($user)->for($expenseType)->for($luz)->create([
        'month' => 1,
        'year' => 2026,
        'concept' => 'Recibo',
        'currency' => 'pen',
        'amount' => '10.00',
    ]);
    Expense::factory()->for($user)->for($expenseType)->for($luz)->create([
        'month' => 1,
        'year' => 2026,
        'concept' => 'Recibo extra',
        'currency' => 'pen',
        'amount' => '5.00',
    ]);
    Expense::factory()->for($user)->for($expenseType)->for($agua)->create([
        'month' => 2,
        'year' => 2026,
        'concept' => 'Agua',
        'currency' => 'usd',
        'amount' => '8.00',
    ]);
    Expense::factory()->for($user)->for($expenseType)->for($restaurants)->create([
        'month' => 1,
        'year' => 2026,
        'concept' => 'Koanna',
        'currency' => 'pen',
        'amount' => '47.00',
    ]);
    Expense::factory()->for($user)->for($expenseType)->for($restaurants)->create([
        'month' => 1,
        'year' => 2026,
        'concept' => 'Trattoria',
        'currency' => 'pen',
        'amount' => '38.50',
    ]);
    Expense::factory()->for($user)->for($expenseType)->for($luz)->create([
        'month' => 1,
        'year' => 2025,
        'concept' => 'Old',
        'currency' => 'pen',
        'amount' => '9.00',
    ]);

    $someoneElse = User::factory()->create();
    $hiddenCategory = Category::factory()->for($someoneElse)->create(['name' => 'Comida']);
    $hiddenSubcategory = Subcategory::factory()->for($hiddenCategory)->create(['name' => 'Restaurantes/bares']);
    $hiddenType = ExpenseType::factory()->for($someoneElse)->create();
    Expense::factory()->for($someoneElse)->for($hiddenType)->for($hiddenSubcategory)->create([
        'month' => 1,
        'year' => 2026,
        'concept' => 'Secreto',
        'currency' => 'pen',
        'amount' => '99.00',
    ]);

    $this->actingAs($user)
        ->get(route('general-report.index', ['year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('variableGroups', 2)
            ->where('variableGroups.0.category', 'Vivienda')
            ->has('variableGroups.0.subcategories', 3)
            ->where('variableGroups.0.subcategories.0.name', 'Luz')
            ->where('variableGroups.0.subcategories.0.months.0.soles', '15.00')
            ->where('variableGroups.0.subcategories.0.months.0.dollars', null)
            ->where('variableGroups.0.subcategories.1.name', 'Agua')
            ->where('variableGroups.0.subcategories.1.months.1.dollars', '8.00')
            ->where('variableGroups.0.subcategories.1.months.1.soles', null)
            ->where('variableGroups.0.subcategories.2.name', 'Renta')
            ->where('variableGroups.0.subcategories.2.months.0.soles', null)
            ->where('variableGroups.0.totals.0.soles', '15.00')
            ->where('variableGroups.0.totals.1.dollars', '8.00')
            ->where('variableGroups.1.category', 'Comida')
            ->where('variableGroups.1.subcategories.0.name', 'Restaurantes/bares')
            ->where('variableGroups.1.subcategories.0.months.0.soles', '85.50')
            ->where('variableGroups.1.totals.0.soles', '85.50')
            ->where('variableTotals.0.soles', '100.50')
            ->where('variableTotals.0.dollars', null)
            ->where('variableTotals.1.dollars', '8.00')
            ->where('variableTotals.1.soles', null)
            ->missing('variableGroups.2'),
        );
});

test('a subcategory used by a fixed expense is a variable row only in a year with a purchase in it', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = reportBillContext();
    FixedExpense::factory()->for($user)->for($expenseType)->for($subcategory)->create();
    Expense::factory()->for($user)->for($expenseType)->for($subcategory)->create([
        'category_id' => $category->id,
        'month' => 1,
        'year' => 2026,
        'currency' => 'pen',
        'amount' => '25.00',
    ]);

    $this->actingAs($user)
        ->get(route('general-report.index', ['year' => 2026]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('variableGroups.0.subcategories.0.name', $subcategory->name)
            ->where('variableGroups.0.subcategories.0.months.0.soles', '25.00')
            ->where('variableTotals.0.soles', '25.00'),
        );

    $this->get(route('general-report.index', ['year' => 2025]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('groups', 1)
            ->has('variableGroups', 0),
        );
});

test('each month uses the amount that applied at the time, and a pause is a dash', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = reportBillContext();
    $expense = FixedExpense::factory()->for($user)->for($expenseType)->for($subcategory)
        ->withAmount('1500.00')
        ->withAmount('1600.00', 2026, 4)
        ->withAmount(null, 2026, 7)
        ->create(['currency' => 'pen']);
    $expense->payments()->create(['year' => 2026, 'month' => 1, 'amount' => '1500.00']);
    $expense->payments()->create(['year' => 2026, 'month' => 5, 'amount' => '1500.00']);

    $this->actingAs($user)
        ->get(route('general-report.index', ['year' => 2026]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('groups.0.expenses.0.months.0.changed', false)
            ->where('groups.0.expenses.0.months.2.soles', '1500.00')
            ->where('groups.0.expenses.0.months.3.soles', '1600.00')
            ->where('groups.0.expenses.0.months.4.changed', true)
            ->where('groups.0.expenses.0.months.6.soles', null)
            ->where('groups.0.expenses.0.months.6.dashSoles', true)
            ->where('totals.6.soles', null),
        );
});
