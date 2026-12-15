<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Models\Vehicle;
use App\Support\WhatsAppNumber;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CustomerPhoneFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_phone_formats_normalize_to_the_same_indonesian_number(): void
    {
        $this->assertSame('628123456789', WhatsAppNumber::normalize('0812-3456-789'));
        $this->assertSame('628123456789', WhatsAppNumber::normalize('+62 812 3456 789'));
        $this->assertSame('628123456789', WhatsAppNumber::normalize('8123456789'));
    }

    public function test_existing_customer_can_log_in_with_a_different_phone_format_and_see_their_order(): void
    {
        Config::set('services.fonnte.token', 'test-token');
        Http::fake([
            'https://api.fonnte.com/send' => Http::response(['status' => true], 200),
        ]);

        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '08123456789',
        ]);
        ServiceOrder::create([
            'order_code' => 'PHONE-ORDER',
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'initial_complaint' => 'Mesin bergetar',
            'status' => 'IN_PROGRESS',
        ]);

        $this->postJson('/api/customer/request-otp', [
            'whatsapp_number' => '+62 812-3456-789',
        ])->assertOk()->assertJsonMissingPath('debug_otp');

        $this->assertSame('628123456789', $customer->fresh()->whatsapp_number);
        $otpCode = $customer->fresh()->otp_code;

        $login = $this->postJson('/api/customer/verify-otp', [
            'whatsapp_number' => '0812 3456 789',
            'otp_code' => $otpCode,
        ])->assertOk();

        $this->withToken($login->json('token'))
            ->getJson('/api/customer/active-service')
            ->assertOk()
            ->assertJsonPath('orders.0.order_code', 'PHONE-ORDER');
    }

    public function test_otp_is_not_saved_or_reported_as_sent_when_whatsapp_delivery_fails(): void
    {
        Config::set('services.fonnte.token', 'test-token');
        Http::fake([
            'https://api.fonnte.com/send' => Http::response(['status' => false], 200),
        ]);
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628123456789',
        ]);

        $this->postJson('/api/customer/request-otp', [
            'whatsapp_number' => '628123456789',
        ])
            ->assertStatus(502)
            ->assertJsonPath('message', 'Kode OTP gagal dikirim ke WhatsApp. Silakan coba kirim ulang.');

        $this->assertNull($customer->fresh()->otp_code);
        $this->assertNull($customer->fresh()->otp_expires_at);
    }

    public function test_otp_request_fails_explicitly_when_fonnte_is_not_configured(): void
    {
        Config::set('services.fonnte.token', null);
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628123456789',
        ]);

        $this->postJson('/api/customer/request-otp', [
            'whatsapp_number' => '628123456789',
        ])
            ->assertStatus(503)
            ->assertJsonMissingPath('debug_otp');

        $this->assertNull($customer->fresh()->otp_code);
    }

    public function test_unregistered_phone_cannot_create_a_customer_account_from_otp_login(): void
    {
        $this->postJson('/api/customer/request-otp', [
            'whatsapp_number' => '8123456789',
        ])->assertUnprocessable()
            ->assertJsonPath('message', 'Nomor WhatsApp belum terdaftar di bengkel. Silakan lakukan check-in terlebih dahulu.');

        $this->assertDatabaseCount('customers', 0);
    }

    public function test_check_in_reuses_a_customer_registered_with_another_phone_format(): void
    {
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '08123456789',
        ]);
        Vehicle::create([
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'brand_model' => 'Mobil Lama',
            'year' => 2018,
            'transmission' => 'MT',
        ]);
        Sanctum::actingAs(User::factory()->create());

        $response = $this->postJson('/api/reception/check-in', [
            'plate_number' => 'AB 1234 CD',
            'customer_name' => 'Pelanggan',
            'whatsapp_number' => '+62 812-3456-789',
            'vehicle_brand_model' => 'Mobil',
            'vehicle_year' => 2020,
            'transmission' => 'AT',
            'initial_complaint' => 'Mesin bergetar',
            'queue_type' => 'onsite',
        ])->assertCreated();

        $this->assertSame($customer->id, $response->json('order.customer_id'));
        $this->assertSame('P-'.str_pad((string) $customer->id, 6, '0', STR_PAD_LEFT), $response->json('order.customer.customer_code'));
        $this->assertSame('628123456789', $customer->fresh()->whatsapp_number);
        $this->assertDatabaseCount('customers', 1);
        $this->assertDatabaseHas('vehicles', [
            'plate_number' => 'AB 1234 CD',
            'year' => 2020,
            'transmission' => 'AT',
        ]);
    }

    public function test_check_in_generates_unique_customer_codes(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $first = $this->postJson('/api/reception/check-in', [
            'plate_number' => 'AB 1234 CD',
            'customer_name' => 'Pelanggan Satu',
            'whatsapp_number' => '08123456789',
            'vehicle_brand_model' => 'Mobil Satu',
            'vehicle_year' => 2020,
            'transmission' => 'AT',
            'initial_complaint' => 'Mesin bergetar',
            'queue_type' => 'onsite',
        ])->assertCreated();

        $second = $this->postJson('/api/reception/check-in', [
            'plate_number' => 'AB 5678 EF',
            'customer_name' => 'Pelanggan Dua',
            'whatsapp_number' => '08129876543',
            'vehicle_brand_model' => 'Mobil Dua',
            'vehicle_year' => 2022,
            'transmission' => 'CVT',
            'initial_complaint' => 'Rem berbunyi',
            'queue_type' => 'onsite',
        ])->assertCreated();

        $this->assertMatchesRegularExpression('/^P-\d+$/', $first->json('order.customer.customer_code'));
        $this->assertNotSame(
            $first->json('order.customer.customer_code'),
            $second->json('order.customer.customer_code')
        );
    }
}
