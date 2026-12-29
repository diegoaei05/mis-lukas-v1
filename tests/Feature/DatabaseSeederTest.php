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
                ])
            ->where('variableGroups', fn ($groups): bool => collect($groups)
                ->mapWithKeys(fn (array $group): array => [$group['category'] => array_column($group['subcategories'], 'name')])
                ->all() === [
                    'PKYTP' => ['Bancos', 'IGV/Renta', 'AWS', 'Godaddy/Name.com', 'Asesoría/Terceros', 'Otros'],
                    'Vivienda' => ['Luz', 'Agua', 'Mantenimiento', 'Gas', 'Limpieza', 'Cosas para el hogar', 'Netflix', 'HBO'],
                    'Financieros' => ['SUNAT (GF)', 'Banco transferencia', 'Wise', 'Seguro Tarjeta (Desg y otros)'],
                    'Comida' => ['Super/mercado', 'Restaurantes/bares', 'Rappi', 'Menus'],
                    'Otros' => ['Gasolina/Parking/Carro', 'Entretenimiento', 'Ropa/Look', 'Taxis', 'Hair treatment', 'Consultas/Examenes/Medicina', 'Viajes', 'Cursos/Talleres', 'Regalos', 'Deportes', 'Otros'],
                ]),
        );
});
