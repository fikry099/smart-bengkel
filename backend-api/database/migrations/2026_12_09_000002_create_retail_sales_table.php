<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('retail_sales', function (Blueprint $table) {
            $table->id();
            $table->string('sale_code', 32)->unique();
            $table->string('customer_name')->nullable();
            $table->decimal('total_amount', 12, 2);
            $table->enum('payment_method', ['CASH', 'TRANSFER', 'QRIS']);
            $table->decimal('amount_received', 12, 2);
            $table->decimal('change_amount', 12, 2)->default(0);
            $table->timestamp('paid_at')->index();
            $table->foreignId('cashier_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('retail_sales');
    }
};
