<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->string('pending_whatsapp_number')->nullable();
            $table->string('phone_change_otp_code', 6)->nullable();
            $table->timestamp('phone_change_otp_expires_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn([
                'pending_whatsapp_number',
                'phone_change_otp_code',
                'phone_change_otp_expires_at',
            ]);
        });
    }
};
