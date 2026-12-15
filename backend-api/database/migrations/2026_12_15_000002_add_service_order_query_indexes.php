<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_orders', function (Blueprint $table) {
            $table->index('created_at', 'service_orders_created_at_idx');
            $table->index(['status', 'paid_at'], 'service_orders_status_paid_at_idx');
        });
    }

    public function down(): void
    {
        Schema::table('service_orders', function (Blueprint $table) {
            $table->dropIndex('service_orders_created_at_idx');
            $table->dropIndex('service_orders_status_paid_at_idx');
        });
    }
};
