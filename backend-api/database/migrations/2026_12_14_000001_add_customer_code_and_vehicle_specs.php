<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->string('customer_code')->nullable()->unique();
        });

        DB::table('customers')
            ->select('id')
            ->orderBy('id')
            ->each(function (object $customer): void {
                DB::table('customers')
                    ->where('id', $customer->id)
                    ->update(['customer_code' => 'P-'.str_pad((string) $customer->id, 6, '0', STR_PAD_LEFT)]);
            });

        Schema::table('vehicles', function (Blueprint $table) {
            $table->unsignedSmallInteger('year')->nullable();
            $table->string('transmission', 3)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $table->dropColumn(['year', 'transmission']);
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropUnique(['customer_code']);
            $table->dropColumn('customer_code');
        });
    }
};
