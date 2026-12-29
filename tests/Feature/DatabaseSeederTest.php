<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('seeding an empty database fills the general report in the order of the sheet', function () {
    $this->seed();

    $user = User::query()->sole();

    expect($user->categories()->inOrder()->pluck('name')->all())
        ->toBe(['PKYTP', 'Vivienda', 'Salud', 'Financieros', 'Comida', 'Otros']);

    $this->actingAs($user)
        ->get(route('general-report.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('groups', fn ($groups): bool => collect($groups)
                ->mapWithKeys(fn (array $group): array => [$group['category'] => array_column($group['expenses'], 'name')])
                ->all() === [
                    'Vivienda' => ['Renta', 'Celular', 'Internet'],
                    'Salud' => ['San Pablo', 'RIMAC'],
                    'Financieros' => ['Transferencia (GF)', 'Transferencia (LD)', 'Seguro Tarjeta Interbank'],
                    'Otros' => ['Primevideo', 'Rappi Pro', 'Cursor', 'Trello', 'Smartfit', 'Pacifico/Carro', 'Jujitsu'],
                ]),
        );
});
