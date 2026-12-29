<?php

use App\Models\Category;
use App\Models\Expense;
use App\Models\ExpenseType;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;

test('the app starts in Spanish', function () {
    expect(File::get(config_path('app.php')))->toContain("env('APP_LOCALE', 'es')")
        ->and(File::get(base_path('.env.example')))->toContain("APP_LOCALE=es\n");
});

test('the language chosen in the browser is used', function (string $locale, string $month, string $currency) {
    $user = User::factory()->create();
    Expense::factory()->for($user)->create(['month' => 1, 'year' => 2026]);

    $this->actingAs($user)
        ->withUnencryptedCookie('locale', $locale)
        ->get(route('expenses.index', ['year' => 2026]))
        ->assertSee('<html lang="'.$locale.'"', false)
        ->assertInertia(fn (Assert $page) => $page
            ->where('locale', $locale)
            ->where('expenses.0.month', $month)
            ->where('months.0.label', $month)
            ->where('months.0.short', mb_substr($month, 0, 3))
            ->where('currencies.1.label', $currency));
})->with([
    'Spanish' => ['es', 'Enero', 'Dólares'],
    'English' => ['en', 'January', 'Dollars'],
]);

test('an unknown language falls back to the app language', function () {
    config(['app.locale' => 'es']);
    app()->setLocale('es');

    $this->withUnencryptedCookie('locale', '../fr')
        ->get(route('login'))
        ->assertInertia(fn (Assert $page) => $page->where('locale', 'es'));
});

test('the names a user typed are the same in both languages', function (string $locale) {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create(['name' => 'Food']);
    $type = ExpenseType::factory()->for($user)->create(['acronym' => 'EF']);
    Expense::factory()->for($user)->for($type)->for($category)->create(['year' => 2026, 'concept' => 'Active']);

    $this->actingAs($user)
        ->withUnencryptedCookie('locale', $locale)
        ->get(route('expenses.index', ['year' => 2026]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('expenses.0.concept', 'Active')
            ->where('expenses.0.category', 'Food')
            ->where('expenses.0.type', 'EF'));
})->with(['es', 'en']);

test('form errors are in Spanish', function () {
    $this->actingAs(User::factory()->create())
        ->withUnencryptedCookie('locale', 'es')
        ->post(route('expense-types.store'), ['acronym' => '', 'description' => ''])
        ->assertInvalid(['acronym' => 'El campo sigla es obligatorio.', 'description' => 'El campo descripción es obligatorio.'], 'createExpenseType');
});

test('a Spanish CSV file is read in both languages, and its mistakes are explained in the chosen one', function (string $locale, string $message) {
    $file = UploadedFile::fake()->createWithContent('gastos.csv', "Mes,Tipo,Concepto,Categoría,Subcategoría,Soles,Dólares\nEnero,EF,Menu,,,27,\nJanero,EF,Menu,,,27,\n");

    $this->actingAs(User::factory()->create())
        ->withCredentials()
        ->withUnencryptedCookie('locale', $locale)
        ->postJson(route('expenses.import.preview.store'), ['year' => 2026, 'file' => $file])
        ->assertJson(['new' => 1, 'problems' => [['line' => 3, 'message' => $message]]]);
})->with([
    'Spanish' => ['es', '"Janero" no es un mes.'],
    'English' => ['en', '"Janero" is not a month.'],
]);

test('account emails are in Spanish', function () {
    app()->setLocale('es');
    $user = User::factory()->create();

    $reset = (string) (new ResetPassword('token'))->toMail($user)->render();
    $verify = (string) (new VerifyEmail)->toMail($user)->render();

    expect($reset)->toContain('¡Hola!', 'Restablecer contraseña', 'Este enlace vence en', 'Saludos,', 'copia y pega')
        ->and($verify)->toContain('Verificar correo electrónico')
        ->and($reset.$verify)->not->toContain('Hello', 'Regards', 'If you', 'All rights');
});

test('every text the server shows has a Spanish version', function () {
    $texts = collect(File::allFiles(app_path()))
        ->flatMap(function (SplFileInfo $file): array {
            preg_match_all('/(?:__|trans_choice)\(\'((?:[^\'\\\\]|\\\\.)+)\'/', File::get($file->getPathname()), $matches);

            return $matches[1];
        })
        ->unique();

    $spanish = File::json(lang_path('es.json'));

    expect($texts)->not->toBeEmpty()
        ->and($texts->reject(fn (string $text): bool => array_key_exists($text, $spanish))->values()->all())->toBe([]);
});

test('every framework message has a Spanish version', function (string $group) {
    $english = Arr::dot(Arr::except(require base_path("vendor/laravel/framework/src/Illuminate/Translation/lang/en/{$group}.php"), ['custom', 'attributes']));
    $spanish = Arr::dot(Arr::except(require lang_path("es/{$group}.php"), ['attributes']));

    expect(array_diff(array_keys($english), array_keys($spanish)))->toBe([]);
})->with(['auth', 'pagination', 'passwords', 'validation']);
