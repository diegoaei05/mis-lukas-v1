<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const array TABLES = ['categories', 'subcategories', 'fixed_expenses'];

    /**
     * The order the report used while it was written in the code.
     */
    private const array CATEGORIES = ['PKYTP', 'Vivienda', 'Salud', 'Financieros', 'Comida', 'Otros'];

    private const array SUBCATEGORIES = [
        'PKYTP' => ['PUNKUYTP', 'IGV/Renta', 'AWS', 'Godaddy/Name.com', 'Asesoría/Terceros', 'Otros'],
        'Vivienda' => ['Luz', 'Agua', 'Mantenimiento', 'Gas', 'Limpieza', 'Cosas para el hogar', 'Netflix', 'HBO'],
        'Financieros' => ['SUNAT (GF)', 'Banco transferencia', 'Wise', 'Seguro Tarjeta (Desg y otros)'],
        'Comida' => ['Super/mercado', 'Restaurantes/bares', 'Rappi', 'Menus'],
        'Otros' => ['Gasolina/Parking/Carro', 'Entretenimiento', 'Ropa/Look', 'Taxis', 'Hair treatment', 'Consultas/Examenes/Medicina', 'Viajes', 'Cursos/Talleres', 'Regalos', 'Otros', 'Deportes'],
    ];

    private const array FIXED_EXPENSES = [
        'Vivienda' => ['Renta', 'Celular', 'Internet'],
        'Salud' => ['San Pablo', 'RIMAC'],
        'Financieros' => ['Transferencia (GF)', 'Transferencia (LD)', 'Seguro Tarjeta Interbank'],
        'Otros' => ['Primevideo', 'Rappi Pro', 'Cursor', 'Trello', 'Smartfit', 'Pacifico/Carro', 'Jujitsu'],
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        foreach (self::TABLES as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->unsignedInteger('position')->nullable();
            });
        }

        foreach (self::CATEGORIES as $index => $name) {
            DB::table('categories')->where('name', $name)->update(['position' => $index + 1]);
        }

        foreach (self::SUBCATEGORIES as $category => $names) {
            $categoryIds = DB::table('categories')->where('name', $category)->select('id');

            foreach ($names as $index => $name) {
                DB::table('subcategories')
                    ->whereIn('category_id', $categoryIds)
                    ->where('name', $name)
                    ->update(['position' => $index + 1]);
            }
        }

        foreach (self::FIXED_EXPENSES as $category => $names) {
            $subcategoryIds = DB::table('subcategories')
                ->whereIn('category_id', DB::table('categories')->where('name', $category)->select('id'))
                ->select('id');

            foreach ($names as $index => $name) {
                DB::table('fixed_expenses')
                    ->whereIn('subcategory_id', $subcategoryIds)
                    ->where('name', $name)
                    ->update(['position' => $index + 1]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        foreach (self::TABLES as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->dropColumn('position');
            });
        }
    }
};
