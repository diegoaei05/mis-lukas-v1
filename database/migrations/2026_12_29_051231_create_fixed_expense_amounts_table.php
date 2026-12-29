<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * The single amount and first month of each fixed expense become its first row.
     */
    public function up(): void
    {
        Schema::create('fixed_expense_amounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fixed_expense_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('started_year')->nullable();
            $table->unsignedTinyInteger('started_month')->nullable();
            $table->decimal('amount', 12, 2)->nullable();
            $table->timestamps();

            $table->unique(['fixed_expense_id', 'started_year', 'started_month'], 'fixed_expense_amounts_start_unique');
        });

        $columns = ['started_year', 'started_month', 'amount', 'created_at', 'updated_at'];

        DB::table('fixed_expense_amounts')->insertUsing(
            ['fixed_expense_id', ...$columns],
            DB::table('fixed_expenses')->select(['id', ...$columns]),
        );

        Schema::table('fixed_expenses', function (Blueprint $table) {
            $table->dropColumn(['amount', 'started_year', 'started_month']);
        });
    }

    /**
     * Reverse the migrations.
     *
     * Only one amount fits back on the expense, so the latest one is kept with the earliest first month.
     */
    public function down(): void
    {
        Schema::table('fixed_expenses', function (Blueprint $table) {
            $table->decimal('amount', 12, 2)->default(0);
            $table->unsignedSmallInteger('started_year')->nullable();
            $table->unsignedTinyInteger('started_month')->nullable();
        });

        DB::table('fixed_expense_amounts')
            ->orderBy('started_year')
            ->orderBy('started_month')
            ->get()
            ->groupBy('fixed_expense_id')
            ->each(function ($amounts, int $fixedExpenseId): void {
                DB::table('fixed_expenses')->where('id', $fixedExpenseId)->update([
                    'amount' => $amounts->whereNotNull('amount')->last()->amount ?? 0,
                    'started_year' => $amounts->first()->started_year,
                    'started_month' => $amounts->first()->started_month,
                ]);
            });

        Schema::dropIfExists('fixed_expense_amounts');
    }
};
