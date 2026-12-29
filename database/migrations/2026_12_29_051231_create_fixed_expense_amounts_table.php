<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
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
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('fixed_expense_amounts');
    }
};
