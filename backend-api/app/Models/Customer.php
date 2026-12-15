<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Customer extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'whatsapp_number',
        'address',
        'otp_code',
        'otp_expires_at',
        'pending_whatsapp_number',
        'phone_change_otp_code',
        'phone_change_otp_expires_at',
    ];

    protected $hidden = [
        'otp_code',
        'otp_expires_at',
        'pending_whatsapp_number',
        'phone_change_otp_code',
        'phone_change_otp_expires_at',
    ];

    protected static function booted(): void
    {
        static::created(function (Customer $customer): void {
            if (! $customer->getAttribute('customer_code')) {
                $customer->forceFill([
                    'customer_code' => 'P-'.str_pad((string) $customer->getKey(), 6, '0', STR_PAD_LEFT),
                ])->saveQuietly();
            }
        });
    }

    public function vehicles()
    {
        return $this->hasMany(Vehicle::class);
    }
}
