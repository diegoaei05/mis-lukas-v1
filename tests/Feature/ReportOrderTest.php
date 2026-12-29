<?php

use App\Models\Category;
use App\Models\FixedExpense;
use App\Models\Subcategory;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('moving a category changes its place in the report and on the categories page', function () {
    $user = User::factory()->create();
    foreach (['Comida', 'Otros', 'Vivienda'] as $name) {
        Subcategory::factory()->for(Category::factory()->for($user)->create(['name' => $name]))->create();
    }
    $vivienda = $user->categories()->where('name', 'Vivienda')->sole();

    $this->actingAs($user)
        ->put(route('categories.position.update', $vivienda), ['direction' => 'up'])
        ->assertRedirect(route('categories.index', ['category' => $vivienda->id]));

    $this->get(route('general-report.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('variableGroups.0.category', 'Comida')
            ->where('variableGroups.1.category', 'Vivienda')
            ->where('variableGroups.2.category', 'Otros'),
        );
    $this->get(route('categories.index'))
        ->assertInertia(fn (Assert $page) => $page->where('categories.1.name', 'Vivienda'));
});

test('renaming a category keeps its place', function () {
    $user = User::factory()->create();
    $first = Category::factory()->for($user)->create(['name' => 'Vivienda', 'position' => 1]);
    Category::factory()->for($user)->create(['name' => 'Comida', 'position' => 2]);

    $this->actingAs($user)
        ->put(route('categories.update', $first), ['name' => 'Zapatos', 'color' => 'green'])
        ->assertSessionHasNoErrors();

    expect($user->categories()->inOrder()->pluck('name')->all())->toBe(['Zapatos', 'Comida']);
});

test('a new category comes after the ordered ones', function () {
    $user = User::factory()->create();
    Category::factory()->for($user)->create(['name' => 'Vivienda', 'position' => 1]);

    $this->actingAs($user)
        ->post(route('categories.store'), ['name' => 'Ahorro', 'color' => 'green'])
        ->assertSessionHasNoErrors();

    expect($user->categories()->inOrder()->pluck('name')->all())->toBe(['Vivienda', 'Ahorro']);
});

test('the first category cannot move up and the last cannot move down', function (string $name, string $direction) {
    $user = User::factory()->create();
    Category::factory()->for($user)->create(['name' => 'Comida', 'position' => 1]);
    Category::factory()->for($user)->create(['name' => 'Vivienda', 'position' => 2]);

    $this->actingAs($user)
        ->put(route('categories.position.update', $user->categories()->where('name', $name)->sole()), ['direction' => $direction])
        ->assertSessionHasNoErrors();

    expect($user->categories()->inOrder()->pluck('name')->all())->toBe(['Comida', 'Vivienda']);
})->with([
    'first up' => ['Comida', 'up'],
    'last down' => ['Vivienda', 'down'],
]);

test('moving a subcategory leaves other categories alone', function () {
    $category = Category::factory()->create();
    $agua = Subcategory::factory()->for($category)->create(['name' => 'Agua']);
    Subcategory::factory()->for($category)->create(['name' => 'Luz']);
    $elsewhere = Subcategory::factory()->create(['position' => 7]);

    $this->actingAs($category->user)
        ->put(route('categories.subcategories.position.update', [$category, $agua]), ['direction' => 'down'])
        ->assertRedirect(route('categories.index', ['category' => $category->id]));

    expect($category->subcategories()->inOrder()->pluck('name')->all())->toBe(['Luz', 'Agua'])
        ->and($elsewhere->fresh()->position)->toBe(7);
});

test('fixed expenses move inside their category and appear in that order', function () {
    $user = User::factory()->create();
    $housing = Subcategory::factory()->for(Category::factory()->for($user)->create(['name' => 'Vivienda', 'position' => 1]))->create();
    $health = Subcategory::factory()->for(Category::factory()->for($user)->create(['name' => 'Salud', 'position' => 2]))->create();
    FixedExpense::factory()->for($user)->for($housing)->create(['name' => 'Internet']);
    $rent = FixedExpense::factory()->for($user)->for($housing)->create(['name' => 'Renta']);
    FixedExpense::factory()->for($user)->for($health)->create(['name' => 'Clínica']);

    $this->actingAs($user)
        ->from(route('fixed-expenses.index', ['month' => 3, 'year' => 2026]))
        ->put(route('fixed-expenses.position.update', $rent), ['direction' => 'up'])
        ->assertRedirect(route('fixed-expenses.index', ['month' => 3, 'year' => 2026]));

    $this->get(route('fixed-expenses.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('fixedExpenses.0.name', 'Renta')
            ->where('fixedExpenses.1.name', 'Internet')
            ->where('fixedExpenses.2.name', 'Clínica'),
        );
});

test('another user cannot change the order', function (Closure $route) {
    $category = Category::factory()->create(['position' => 1]);
    $subcategory = Subcategory::factory()->for($category)->create(['position' => 1]);
    $fixedExpense = FixedExpense::factory()->for($category->user)->for($subcategory)->create(['position' => 1]);

    $this->actingAs(User::factory()->create())
        ->put($route($category, $subcategory, $fixedExpense), ['direction' => 'down'])
        ->assertRedirect(route('dashboard'));
})->with([
    'category' => [fn (Category $category) => route('categories.position.update', $category)],
    'subcategory' => [fn (Category $category, Subcategory $subcategory) => route('categories.subcategories.position.update', [$category, $subcategory])],
    'fixed expense' => [fn (Category $category, Subcategory $subcategory, FixedExpense $fixedExpense) => route('fixed-expenses.position.update', $fixedExpense)],
]);

test('guests cannot change the order', function () {
    $this->put(route('categories.position.update', Category::factory()->create()), ['direction' => 'up'])
        ->assertRedirect(route('login'));
});

test('a direction must be up or down', function () {
    $category = Category::factory()->create();

    $this->actingAs($category->user)
        ->put(route('categories.position.update', $category), ['direction' => 'sideways'])
        ->assertInvalid('direction');
});
