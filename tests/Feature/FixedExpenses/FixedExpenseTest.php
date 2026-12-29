<?php

use App\Enums\Currency;
use App\Enums\Month;
use App\Models\Category;
use App\Models\ExpenseType;
use App\Models\FixedExpense;
use App\Models\FixedExpensePayment;
use App\Models\Subcategory;
use App\Models\User;
use Database\Seeders\FixedExpenseSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * @return array{user: User, category: Category, subcategory: Subcategory, expenseType: ExpenseType}
 */
function fixedBillContext(): array
{
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create(['name' => 'Vivienda']);
    $subcategory = Subcategory::factory()->for($category)->create(['name' => 'Netflix']);
    $expenseType = ExpenseType::factory()->for($user)->create([
        'acronym' => 'IO',
        'description' => 'IO credit card',
    ]);

    return compact('user', 'category', 'subcategory', 'expenseType');
}

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function fixedExpensePayload(Category $category, Subcategory $subcategory, ExpenseType $expenseType, array $overrides = []): array
{
    return array_merge([
        'name' => 'Netflix',
        'expense_type_id' => $expenseType->id,
        'category_id' => $category->id,
        'subcategory_id' => $subcategory->id,
        'currency' => 'pen',
        'amount' => '45.00',
        'started_month' => 1,
        'started_year' => 2026,
        'amounts' => [['amount' => '45.00', 'started_month' => 1, 'started_year' => 2026]],
        'ended_month' => null,
        'ended_year' => null,
        'view_month' => 1,
        'view_year' => 2026,
    ], $overrides);
}

test('guests are redirected to the login page', function () {
    $this->get(route('fixed-expenses.index'))
        ->assertRedirect(route('login'));
});

test('guests cannot create a fixed expense', function () {
    $this->post(route('fixed-expenses.store'), [
        'name' => 'Netflix',
    ])->assertRedirect(route('login'));

    expect(FixedExpense::query()->count())->toBe(0);
});

test('unverified users are redirected to the email verification prompt', function () {
    $user = User::factory()->unverified()->create();

    $this->actingAs($user)
        ->get(route('fixed-expenses.index'))
        ->assertRedirect(route('verification.notice'));
});

test('the fixed expense page opens on the current month and year', function () {
    $this->travelTo('2026-03-15');
    ['user' => $user] = fixedBillContext();

    $this->actingAs($user)
        ->get(route('fixed-expenses.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('fixed-expenses/index')
            ->where('month', 3)
            ->where('year', 2026),
        );
});

test('the year buttons include the neighbors and every year with a payment', function () {
    $this->travelTo('2026-03-15');
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();

    $expense = FixedExpense::factory()->for($user)->create([
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
    ]);
    $expense->payments()->create(['year' => 2022, 'month' => 5, 'amount' => '45.00']);

    $otherBill = FixedExpense::factory()->create();
    $otherBill->payments()->create(['year' => 2019, 'month' => 5, 'amount' => '45.00']);

    $this->actingAs($user)
        ->get(route('fixed-expenses.index', ['month' => 3, 'year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('years', [2022, 2025, 2026, 2027]),
        );
});

test('a user sees their expense in every month', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();

    $this->actingAs($user)
        ->post(route('fixed-expenses.store'), fixedExpensePayload($category, $subcategory, $expenseType, [
            'name' => ' Netflix ',
            'amount' => '45,00',
        ]))
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]));

    $expense = $user->fixedExpenses()->first();

    expect($expense)->not->toBeNull()
        ->and($expense->name)->toBe('Netflix')
        ->and($expense->amounts()->sole()->amount)->toBe('45.00')
        ->and($expense->currency)->toBe(Currency::Pen);

    $someoneElse = User::factory()->create();
    $hiddenCategory = Category::factory()->for($someoneElse)->create();
    $hiddenSubcategory = Subcategory::factory()->for($hiddenCategory)->create();
    $hiddenType = ExpenseType::factory()->for($someoneElse)->create(['acronym' => 'EF']);
    FixedExpense::factory()->create([
        'user_id' => $someoneElse->id,
        'expense_type_id' => $hiddenType->id,
        'subcategory_id' => $hiddenSubcategory->id,
        'name' => 'Luz',
    ]);

    $this->actingAs($user)
        ->get(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('fixedExpenses', 1)
            ->where('fixedExpenses.0.name', 'Netflix')
            ->where('fixedExpenses.0.type', 'IO')
            ->where('fixedExpenses.0.category', 'Vivienda')
            ->where('fixedExpenses.0.subcategory', 'Netflix')
            ->where('fixedExpenses.0.soles', '45.00')
            ->where('fixedExpenses.0.dollars', null)
            ->where('fixedExpenses.0.paidAmount', null)
            ->missing('fixedExpenses.1'),
        );

    $this->actingAs($user)
        ->get(route('fixed-expenses.index', ['month' => 2, 'year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('fixedExpenses', 1)
            ->where('fixedExpenses.0.name', 'Netflix'),
        );
});

test('a user can mark an expense paid for one month and clear that mark only', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();

    $this->actingAs($user)->post(route('fixed-expenses.store'), fixedExpensePayload($category, $subcategory, $expenseType, [
        'amount' => '45.00',
    ]));

    $expense = $user->fixedExpenses()->first();

    $this->actingAs($user)
        ->post(route('fixed-expenses.payments.store', $expense), [
            'month' => 1,
            'year' => 2026,
            'amount' => '49.90',
        ])
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]));

    $this->actingAs($user)
        ->post(route('fixed-expenses.payments.store', $expense), [
            'month' => 2,
            'year' => 2026,
            'amount' => '45.00',
        ]);

    $january = $expense->payments()->where('month', 1)->where('year', 2026)->first();

    expect($expense->amounts()->sole()->amount)->toBe('45.00')
        ->and($january->amount)->toBe('49.90');

    $this->actingAs($user)
        ->delete(route('fixed-expenses.payments.destroy', $expense), [
            'month' => 1,
            'year' => 2026,
        ])
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]));

    expect($expense->payments()->where('month', 1)->where('year', 2026)->exists())->toBeFalse()
        ->and($expense->payments()->where('month', 2)->where('year', 2026)->exists())->toBeTrue()
        ->and($expense->fresh())->not->toBeNull();
});

test('a fixed expense is saved for the signed-in user when another user id is submitted', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $someoneElse = User::factory()->create();

    $this->actingAs($user)
        ->post(route('fixed-expenses.store'), fixedExpensePayload($category, $subcategory, $expenseType, [
            'user_id' => $someoneElse->id,
        ]))
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]));

    expect($user->fixedExpenses()->count())->toBe(1)
        ->and($someoneElse->fixedExpenses()->count())->toBe(0);
});

test('a fixed expense name is required', function (string $name) {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();

    $this->actingAs($user)
        ->from(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->post(route('fixed-expenses.store'), fixedExpensePayload($category, $subcategory, $expenseType, [
            'name' => $name,
        ]))
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->assertInvalid(['name' => 'The name field is required.'], 'createFixedExpense');

    expect($user->fixedExpenses()->count())->toBe(0);
})->with(['', '   ']);

test('a user cannot create a fixed expense with a name they already use', function (string $name) {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $existing = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Netflix',
    ]);

    $this->actingAs($user)
        ->from(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->post(route('fixed-expenses.store'), fixedExpensePayload($category, $subcategory, $expenseType, [
            'name' => $name,
        ]))
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->assertInvalid(['name' => 'You already have a fixed expense with this name.'], 'createFixedExpense');

    expect($user->fixedExpenses()->count())->toBe(1);
})->with(['Netflix', 'netflix', ' Netflix ']);

test('a usual amount is required', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();

    $payload = fixedExpensePayload($category, $subcategory, $expenseType);
    unset($payload['amount']);

    $this->actingAs($user)
        ->from(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->post(route('fixed-expenses.store'), $payload)
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->assertInvalid(['amount' => 'The amount field is required.'], 'createFixedExpense');

    expect($user->fixedExpenses()->count())->toBe(0);
});

test('a subcategory from another category is rejected', function () {
    ['user' => $user, 'category' => $category, 'expenseType' => $expenseType] = fixedBillContext();
    $otherCategory = Category::factory()->for($user)->create(['name' => 'Otros']);
    $otherSubcategory = Subcategory::factory()->for($otherCategory)->create(['name' => 'Taxis']);

    $this->actingAs($user)
        ->from(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->post(route('fixed-expenses.store'), fixedExpensePayload($category, $otherSubcategory, $expenseType))
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->assertInvalid(['subcategory_id' => 'The subcategory does not belong to the selected category.'], 'createFixedExpense');

    expect($user->fixedExpenses()->count())->toBe(0);
});

test('another user\'s expense type sends the user to the dashboard', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory] = fixedBillContext();
    $someoneElse = User::factory()->create();
    $hiddenType = ExpenseType::factory()->for($someoneElse)->create();

    $this->actingAs($user)
        ->post(route('fixed-expenses.store'), fixedExpensePayload($category, $subcategory, $hiddenType))
        ->assertRedirect(route('dashboard'));

    expect(FixedExpense::query()->count())->toBe(0);
});

test('another user\'s subcategory sends the user to the dashboard', function () {
    ['user' => $user, 'category' => $category, 'expenseType' => $expenseType] = fixedBillContext();
    $someoneElse = User::factory()->create();
    $hiddenCategory = Category::factory()->for($someoneElse)->create();
    $hiddenSubcategory = Subcategory::factory()->for($hiddenCategory)->create();

    $this->actingAs($user)
        ->post(route('fixed-expenses.store'), fixedExpensePayload($category, $hiddenSubcategory, $expenseType))
        ->assertRedirect(route('dashboard'));

    expect(FixedExpense::query()->count())->toBe(0);
});

test('the owner can pay their expense and another user cannot', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
    ]);
    $someoneElse = User::factory()->create();

    expect(Gate::forUser($user)->inspect('pay', $expense)->allowed())->toBeTrue()
        ->and(Gate::forUser($someoneElse)->inspect('pay', $expense)->denied())->toBeTrue();

    $this->actingAs($someoneElse)
        ->post(route('fixed-expenses.payments.store', $expense), [
            'month' => 1,
            'year' => 2026,
            'amount' => '45.00',
        ])
        ->assertRedirect(route('dashboard'));

    expect(FixedExpensePayment::query()->count())->toBe(0);
});

test('a subcategory that has a fixed expense cannot be deleted', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
    ]);

    $this->actingAs($user)
        ->delete(route('categories.subcategories.destroy', [$category, $subcategory]))
        ->assertRedirect(route('categories.index', ['category' => $category->id]));

    expect($subcategory->fresh())->not->toBeNull();
});

test('an expense type that has a fixed expense cannot be deleted', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
    ]);

    expect(fn () => $expenseType->delete())->toThrow(QueryException::class);
    expect($expenseType->fresh())->not->toBeNull();
});

test('deleting a user deletes their fixed expenses', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
    ]);
    $expense->payments()->create(['month' => 1, 'year' => 2026, 'amount' => '45.00']);

    $user->delete();

    expect(FixedExpense::query()->whereKey($expense->id)->exists())->toBeFalse()
        ->and(FixedExpensePayment::query()->count())->toBe(0);
});

test('a user can edit their fixed expense and keep a paid month', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->withAmount('45.00')->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Netflix',
        'currency' => Currency::Pen,
    ]);
    $expense->payments()->create(['month' => 1, 'year' => 2026, 'amount' => '49.90']);

    $salud = Category::factory()->for($user)->create(['name' => 'Salud']);
    $rimac = Subcategory::factory()->for($salud)->create(['name' => 'RIMAC']);
    $efectivo = ExpenseType::factory()->for($user)->create([
        'acronym' => 'EF',
        'description' => 'Efectivo',
    ]);

    $this->actingAs($user)
        ->put(route('fixed-expenses.update', $expense), [
            'name' => ' Netflix Plus ',
            'expense_type_id' => $efectivo->id,
            'category_id' => $salud->id,
            'subcategory_id' => $rimac->id,
            'currency' => 'pen',
            'amounts' => [['amount' => '100,00', 'started_month' => null, 'started_year' => null]],
            'ended_month' => null,
            'ended_year' => null,
            'view_month' => 3,
            'view_year' => 2026,
        ])
        ->assertRedirect(route('fixed-expenses.index', ['month' => 3, 'year' => 2026]));

    $expense->refresh();

    expect($expense->name)->toBe('Netflix Plus')
        ->and($expense->amounts()->sole()->amount)->toBe('100.00')
        ->and($expense->currency)->toBe(Currency::Pen)
        ->and($expense->expense_type_id)->toBe($efectivo->id)
        ->and($expense->subcategory_id)->toBe($rimac->id)
        ->and($expense->payments()->first()->amount)->toBe('49.90');
});

test('a user can save a fixed expense without changing its name', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Netflix',
    ]);

    $this->actingAs($user)
        ->put(route('fixed-expenses.update', $expense), fixedExpensePayload($category, $subcategory, $expenseType, [
            'name' => 'netflix',
            'amounts' => [['amount' => '50.00', 'started_month' => null, 'started_year' => null]],
        ]))
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]));

    expect($expense->fresh()->name)->toBe('netflix')
        ->and($expense->amounts()->sole()->amount)->toBe('50.00');
});

test('a user cannot rename a fixed expense to a name they already use', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Netflix',
    ]);
    FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Luz',
    ]);

    $this->actingAs($user)
        ->from(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->put(route('fixed-expenses.update', $expense), fixedExpensePayload($category, $subcategory, $expenseType, [
            'name' => 'luz',
        ]))
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]))
        ->assertInvalid(['name' => 'You already have a fixed expense with this name.'], 'updateFixedExpense-'.$expense->id);

    expect($expense->fresh()->name)->toBe('Netflix');
});

test('a user can delete their fixed expense and its paid months', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Netflix',
    ]);
    $expense->payments()->create(['month' => 1, 'year' => 2026, 'amount' => '45.00']);

    $this->actingAs($user)
        ->delete(route('fixed-expenses.destroy', $expense), [
            'view_month' => 1,
            'view_year' => 2026,
        ])
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]));

    expect(FixedExpense::query()->whereKey($expense->id)->exists())->toBeFalse()
        ->and(FixedExpensePayment::query()->count())->toBe(0);
});

test('another user cannot delete a fixed expense', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Netflix',
    ]);
    $someoneElse = User::factory()->create();

    $this->actingAs($someoneElse)
        ->delete(route('fixed-expenses.destroy', $expense))
        ->assertRedirect(route('dashboard'));

    expect(Gate::forUser($user)->inspect('delete', $expense)->allowed())->toBeTrue()
        ->and(Gate::forUser($someoneElse)->inspect('delete', $expense)->denied())->toBeTrue()
        ->and($expense->fresh())->not->toBeNull();
});

test('another user cannot edit a fixed expense', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->withAmount('45.00')->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Netflix',
    ]);
    $someoneElse = User::factory()->create();

    $this->actingAs($someoneElse)
        ->put(route('fixed-expenses.update', $expense), [
            'name' => 'Stolen',
            'expense_type_id' => $expenseType->id,
            'category_id' => $subcategory->category_id,
            'subcategory_id' => $subcategory->id,
            'currency' => 'pen',
            'amount' => '10.00',
        ])
        ->assertRedirect(route('dashboard'));

    expect($expense->fresh()->name)->toBe('Netflix')
        ->and($expense->amounts()->sole()->amount)->toBe('45.00');
});

test('the fixed expense seeder creates the expenses from the sheet at 100 and does not overwrite them', function () {
    $user = User::factory()->create();
    ExpenseType::factory()->for($user)->create(['acronym' => 'IB', 'description' => 'Interbank']);

    $this->seed(FixedExpenseSeeder::class);

    $renta = $user->fixedExpenses()->where('name', 'Renta')->with('subcategory.category')->first();
    $cursor = $user->fixedExpenses()->where('name', 'Cursor')->first();

    expect($user->fixedExpenses()->count())->toBe(15)
        ->and($renta)->not->toBeNull()
        ->and($renta->amounts()->sole()->amount)->toBe('100.00')
        ->and($renta->currency)->toBe(Currency::Pen)
        ->and($renta->subcategory->category->name)->toBe('Vivienda')
        ->and($cursor->currency)->toBe(Currency::Usd)
        ->and($user->categories()->where('name', 'Salud')->exists())->toBeTrue();

    $renta->amounts()->sole()->update(['amount' => '50.00']);

    $this->seed(FixedExpenseSeeder::class);

    expect($user->fixedExpenses()->count())->toBe(15)
        ->and($renta->amounts()->sole()->amount)->toBe('50.00');
});

test('ending an expense keeps it and marks later months inactive', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->withAmount('1000.00')->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Renta',
    ]);
    $expense->payments()->create(['month' => 8, 'year' => 2026, 'amount' => '1000.00']);

    $this->actingAs($user)
        ->put(route('fixed-expenses.update', $expense), fixedExpensePayload($category, $subcategory, $expenseType, [
            'name' => 'Renta',
            'amounts' => [['amount' => '1000.00', 'started_month' => null, 'started_year' => null]],
            'ended_month' => 6,
            'ended_year' => 2026,
        ]))
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]));

    $expense->refresh();

    expect($expense->ended_year)->toBe(2026)
        ->and($expense->ended_month)->toBe(Month::Junio)
        ->and($expense->usualAmountDuring(2026, 6))->toBe('1000.00')
        ->and($expense->usualAmountDuring(2026, 7))->toBeNull()
        ->and($expense->amountDuring(2026, 8, $expense->payments()->first()))->toBe('1000.00')
        ->and($expense->statusLabel(2026, 7))->toBe('Ended · Junio 2026');

    $this->actingAs($user)
        ->get(route('fixed-expenses.index', ['month' => 7, 'year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('fixedExpenses.0.status', 'Ended · Junio 2026')
            ->where('fixedExpenses.0.active', false)
            ->where('fixedExpenses.0.paidAmount', null),
        );

    $this->actingAs($user)
        ->from(route('fixed-expenses.index', ['month' => 7, 'year' => 2026]))
        ->post(route('fixed-expenses.payments.store', $expense), [
            'month' => 7,
            'year' => 2026,
            'amount' => '1000.00',
        ])
        ->assertInvalid(['amount' => 'This month is after the expense ended.'], 'payment-'.$expense->id);
});

test('resuming an expense clears its end', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Renta',
        'ended_year' => 2026,
        'ended_month' => 6,
    ]);

    $this->actingAs($user)
        ->put(route('fixed-expenses.update', $expense), fixedExpensePayload($category, $subcategory, $expenseType, [
            'name' => 'Renta',
            'view_month' => 7,
        ]))
        ->assertRedirect(route('fixed-expenses.index', ['month' => 7, 'year' => 2026]));

    $expense->refresh();

    expect($expense->ended_year)->toBeNull()
        ->and($expense->ended_month)->toBeNull()
        ->and($expense->statusLabel(2026, 7))->toBe('Active');
});

test('another user cannot end a fixed expense', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'name' => 'Renta',
    ]);
    $someoneElse = User::factory()->create();

    $this->actingAs($someoneElse)
        ->put(route('fixed-expenses.update', $expense), fixedExpensePayload($category, $subcategory, $expenseType, [
            'ended_month' => 6,
            'ended_year' => 2026,
        ]))
        ->assertRedirect(route('dashboard'));

    expect($expense->fresh()->ended_year)->toBeNull();
});

test('the fixed expense seeder skips a user who has no expense type', function () {
    $user = User::factory()->create();

    $this->seed(FixedExpenseSeeder::class);

    expect($user->fixedExpenses()->count())->toBe(0);
});

test('the currency cannot change after a month is marked paid', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'currency' => Currency::Pen,
    ]);
    $expense->payments()->create(['month' => 1, 'year' => 2026, 'amount' => '49.90']);

    $this->actingAs($user)
        ->put(route('fixed-expenses.update', $expense), fixedExpensePayload($category, $subcategory, $expenseType, ['currency' => 'usd']))
        ->assertInvalid(['currency' => 'The currency cannot change after a month has been marked paid.'], 'updateFixedExpense-'.$expense->id);

    expect($expense->fresh()->currency)->toBe(Currency::Pen);
});

test('the currency can change while no month is paid', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'currency' => Currency::Pen,
    ]);

    $this->actingAs($user)
        ->put(route('fixed-expenses.update', $expense), fixedExpensePayload($category, $subcategory, $expenseType, ['currency' => 'usd']))
        ->assertRedirect(route('fixed-expenses.index', ['month' => 1, 'year' => 2026]));

    expect($expense->fresh()->currency)->toBe(Currency::Usd);
});

test('a month cannot be paid twice', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
    ]);
    $expense->payments()->create(['month' => 1, 'year' => 2026, 'amount' => '45.00']);

    $this->actingAs($user)
        ->post(route('fixed-expenses.payments.store', $expense), ['month' => 1, 'year' => 2026, 'amount' => '60.00'])
        ->assertInvalid(['amount' => 'This expense is already marked paid for this month.'], 'payment-'.$expense->id);

    expect($expense->payments()->pluck('amount')->all())->toBe(['45.00']);
});

test('clearing a month that is not paid leaves the other payments', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
    ]);
    $expense->payments()->create(['month' => 1, 'year' => 2026, 'amount' => '45.00']);

    $this->actingAs($user)
        ->delete(route('fixed-expenses.payments.destroy', $expense), ['month' => 2, 'year' => 2026])
        ->assertRedirect(route('dashboard'));

    expect($expense->payments()->count())->toBe(1);
});

test('another user cannot clear a payment', function () {
    $expense = FixedExpense::factory()->create();
    $expense->payments()->create(['month' => 1, 'year' => 2026, 'amount' => '45.00']);

    $this->actingAs(User::factory()->create())
        ->delete(route('fixed-expenses.payments.destroy', $expense), ['month' => 1, 'year' => 2026])
        ->assertRedirect(route('dashboard'));

    expect($expense->payments()->count())->toBe(1);
});

test('guests cannot change a fixed expense', function (string $method, string $route) {
    $expense = FixedExpense::factory()->create(['name' => 'Renta']);
    $expense->payments()->create(['month' => 1, 'year' => 2026, 'amount' => '45.00']);

    $this->{$method}(route($route, $expense), ['name' => 'Netflix', 'month' => 1, 'year' => 2026, 'amount' => '1.00'])
        ->assertRedirect(route('login'));

    expect($expense->fresh()->name)->toBe('Renta')
        ->and($expense->payments()->pluck('amount')->all())->toBe(['45.00']);
})->with([
    'edit' => ['put', 'fixed-expenses.update'],
    'delete' => ['delete', 'fixed-expenses.destroy'],
    'mark paid' => ['post', 'fixed-expenses.payments.store'],
    'clear payment' => ['delete', 'fixed-expenses.payments.destroy'],
]);

test('a month paid twice at the same moment shows the already paid message', function () {
    ['user' => $user, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
    ]);
    FixedExpensePayment::creating(function (FixedExpensePayment $payment): void {
        DB::table('fixed_expense_payments')->insert([
            'fixed_expense_id' => $payment->fixed_expense_id,
            'year' => $payment->year,
            'month' => $payment->month->value,
            'amount' => $payment->amount,
        ]);
    });

    $this->actingAs($user)
        ->post(route('fixed-expenses.payments.store', $expense), ['month' => 1, 'year' => 2026, 'amount' => '45.00'])
        ->assertInvalid(['amount' => 'This expense is already marked paid for this month.'], 'payment-'.$expense->id);
});

test('a new fixed expense needs a start month', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();

    $this->actingAs($user)
        ->post(route('fixed-expenses.store'), fixedExpensePayload($category, $subcategory, $expenseType, [
            'started_month' => null,
            'started_year' => null,
        ]))
        ->assertInvalid(['started_month', 'started_year'], 'createFixedExpense');

    $this->assertDatabaseEmpty('fixed_expenses');
});

test('months before the start are inactive and cannot be paid', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();

    $this->actingAs($user)
        ->post(route('fixed-expenses.store'), fixedExpensePayload($category, $subcategory, $expenseType, [
            'started_month' => 3,
            'started_year' => 2026,
        ]))
        ->assertSessionHasNoErrors();

    $expense = $user->fixedExpenses()->sole();

    expect($expense->amountDuring(2025, 12, null))->toBeNull()
        ->and($expense->amountDuring(2026, 2, null))->toBeNull()
        ->and($expense->amountDuring(2026, 3, null))->toBe('45.00')
        ->and($expense->amountDuring(2027, 1, null))->toBe('45.00');

    $this->get(route('fixed-expenses.index', ['month' => 2, 'year' => 2026]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('fixedExpenses.0.status', 'Starts · Marzo 2026')
            ->where('fixedExpenses.0.active', false),
        );

    $this->post(route('fixed-expenses.payments.store', $expense), ['month' => 2, 'year' => 2026, 'amount' => '45.00'])
        ->assertInvalid(['amount' => 'This month is before the expense starts.'], 'payment-'.$expense->id);
});

test('a payment recorded before the start still counts', function () {
    $expense = FixedExpense::factory()->withAmount('45.00', 2026, 3)->create();
    $payment = $expense->payments()->create(['month' => 1, 'year' => 2026, 'amount' => '49.90']);

    expect($expense->amountDuring(2026, 1, $payment))->toBe('49.90');
});

test('an expense without a start has always applied', function () {
    $expense = FixedExpense::factory()->withAmount('45.00')->create();

    expect($expense->amountDuring(2015, 1, null))->toBe('45.00');
});

test('an invalid period is not saved', function (array $period, string $field) {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->withAmount('30.00')->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'ended_year' => 2026,
        'ended_month' => 6,
    ]);

    $this->actingAs($user)
        ->put(route('fixed-expenses.update', $expense), fixedExpensePayload($category, $subcategory, $expenseType, $period))
        ->assertInvalid([$field], 'updateFixedExpense-'.$expense->id);

    expect($expense->fresh()->ended_month)->toBe(Month::Junio)
        ->and($expense->amounts()->sole()->amount)->toBe('30.00');
})->with([
    'end before start' => [['amounts' => [['amount' => '45.00', 'started_month' => 5, 'started_year' => 2026]], 'ended_month' => 4, 'ended_year' => 2026], 'ended_month'],
    'end before the last amount starts' => [['amounts' => [['amount' => '45.00'], ['amount' => '50.00', 'started_month' => 5, 'started_year' => 2026]], 'ended_month' => 4, 'ended_year' => 2026], 'ended_month'],
    'end month without a year' => [['ended_month' => 4], 'ended_year'],
    'start year without a month' => [['amounts' => [['amount' => '45.00', 'started_year' => 2026]]], 'amounts.0.started_month'],
    'year out of range' => [['ended_month' => 4, 'ended_year' => 2101], 'ended_year'],
    'no amounts' => [['amounts' => []], 'amounts'],
    'an empty amount that is not paused' => [['amounts' => [['amount' => '']]], 'amounts.0.amount'],
    'an amount of zero' => [['amounts' => [['amount' => '0']]], 'amounts.0.amount'],
    'two amounts in the same month' => [['amounts' => [['amount' => '45.00', 'started_month' => 5, 'started_year' => 2026], ['amount' => '50.00', 'started_month' => 5, 'started_year' => 2026]]], 'amounts.1.started_month'],
    'two amounts without a month' => [['amounts' => [['amount' => '45.00'], ['amount' => '50.00']]], 'amounts.1.started_month'],
    'a row that is not a list of fields' => [['amounts' => ['45.00']], 'amounts.0'],
]);

test('a form without the end fields does not resume an ended expense', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->create([
        'user_id' => $user->id,
        'expense_type_id' => $expenseType->id,
        'subcategory_id' => $subcategory->id,
        'ended_year' => 2026,
        'ended_month' => 6,
    ]);
    $payload = fixedExpensePayload($category, $subcategory, $expenseType);
    unset($payload['ended_month'], $payload['ended_year']);

    $this->actingAs($user)
        ->put(route('fixed-expenses.update', $expense), $payload)
        ->assertInvalid(['ended_month', 'ended_year'], 'updateFixedExpense-'.$expense->id);

    expect($expense->fresh()->ended_year)->toBe(2026);
});

test('a new amount changes the months from its start and leaves the earlier ones', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->for($user)->for($expenseType)->for($subcategory)->withAmount('1500.00')->create(['name' => 'Renta']);

    $this->actingAs($user)
        ->put(route('fixed-expenses.update', $expense), fixedExpensePayload($category, $subcategory, $expenseType, [
            'name' => 'Renta',
            'amounts' => [
                ['amount' => '1600,50', 'started_month' => 4, 'started_year' => 2026],
                ['amount' => '1500.00', 'started_month' => null, 'started_year' => null],
            ],
        ]))
        ->assertSessionHasNoErrors();

    $expense = $expense->fresh();

    expect($expense->amountDuring(2025, 12, null))->toBe('1500.00')
        ->and($expense->amountDuring(2026, 3, null))->toBe('1500.00')
        ->and($expense->amountDuring(2026, 4, null))->toBe('1600.50')
        ->and($expense->amountDuring(2027, 1, null))->toBe('1600.50');

    $this->get(route('fixed-expenses.index', ['month' => 3, 'year' => 2026]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('fixedExpenses.0.soles', '1500.00')
            ->where('fixedExpenses.0.amounts', [
                ['amount' => '1500.00', 'startedYear' => null, 'startedMonth' => null],
                ['amount' => '1600.50', 'startedYear' => 2026, 'startedMonth' => 4],
            ]),
        );
});

test('a paused month has no amount and cannot be paid until a new amount starts', function () {
    ['user' => $user, 'category' => $category, 'subcategory' => $subcategory, 'expenseType' => $expenseType] = fixedBillContext();
    $expense = FixedExpense::factory()->for($user)->for($expenseType)->for($subcategory)->create(['name' => 'Smartfit']);

    $this->actingAs($user)
        ->put(route('fixed-expenses.update', $expense), fixedExpensePayload($category, $subcategory, $expenseType, [
            'name' => 'Smartfit',
            'amounts' => [
                ['amount' => '100.00', 'started_month' => 1, 'started_year' => 2026],
                ['amount' => '100.00', 'paused' => '1', 'started_month' => 7, 'started_year' => 2026],
                ['amount' => '120.00', 'paused' => '0', 'started_month' => 10, 'started_year' => 2026],
            ],
        ]))
        ->assertSessionHasNoErrors();

    $expense = $expense->fresh();

    expect($expense->amountDuring(2026, 6, null))->toBe('100.00')
        ->and($expense->amountDuring(2026, 7, null))->toBeNull()
        ->and($expense->amountDuring(2026, 9, null))->toBeNull()
        ->and($expense->amountDuring(2026, 10, null))->toBe('120.00')
        ->and($expense->statusLabel(2026, 6))->toBe('Active')
        ->and($expense->statusLabel(2026, 10))->toBe('Active');

    $this->get(route('fixed-expenses.index', ['month' => 8, 'year' => 2026]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('fixedExpenses.0.status', 'Paused')
            ->where('fixedExpenses.0.active', false)
            ->where('fixedExpenses.0.soles', null),
        );

    $this->post(route('fixed-expenses.payments.store', $expense), ['month' => 8, 'year' => 2026, 'amount' => '100.00'])
        ->assertInvalid(['amount' => 'This expense is paused in this month.'], 'payment-'.$expense->id);

    expect($expense->payments()->exists())->toBeFalse();
});

test('a payment already recorded in a paused month still counts', function () {
    $expense = FixedExpense::factory()->withAmount('100.00')->withAmount(null, 2026, 7)->create();
    $payment = $expense->payments()->create(['month' => 8, 'year' => 2026, 'amount' => '99.00']);

    expect($expense->amountDuring(2026, 8, $payment))->toBe('99.00');
});

test('an expense that ended while paused shows its end', function () {
    $expense = FixedExpense::factory()
        ->withAmount('100.00')
        ->withAmount(null, 2026, 7)
        ->create(['ended_year' => 2026, 'ended_month' => 9]);

    expect($expense->statusLabel(2026, 8))->toBe('Paused')
        ->and($expense->statusLabel(2026, 10))->toBe('Ended · Septiembre 2026');
});

test('deleting a fixed expense deletes its amounts', function () {
    $expense = FixedExpense::factory()->create();

    $this->actingAs($expense->user)->delete(route('fixed-expenses.destroy', $expense));

    $this->assertDatabaseEmpty('fixed_expense_amounts');
});
