<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CustomerProfileManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_update_profile_and_normalize_whatsapp_number(): void
    {
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628123456789',
        ]);
        Sanctum::actingAs($customer);

        $this->putJson('/api/customer/profile', [
            'name' => 'Nama Baru',
            'whatsapp_number' => '+62 812-3456-789',
        ])
            ->assertOk()
            ->assertJsonPath('customer.name', 'Nama Baru')
            ->assertJsonPath('customer.whatsapp_number', '628123456789');

        $this->assertDatabaseHas('customers', [
            'id' => $customer->id,
            'name' => 'Nama Baru',
            'whatsapp_number' => '628123456789',
        ]);
    }

    public function test_customer_cannot_change_to_a_number_owned_in_another_format(): void
    {
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628111111111',
        ]);
        Customer::create([
            'name' => 'Pelanggan Lain',
            'whatsapp_number' => '08123456789',
        ]);
        Sanctum::actingAs($customer);

        $this->putJson('/api/customer/profile', [
            'name' => 'Nama Baru',
            'whatsapp_number' => '+62 812-3456-789',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('whatsapp_number');

        $this->assertDatabaseHas('customers', [
            'id' => $customer->id,
            'name' => 'Pelanggan',
            'whatsapp_number' => '628111111111',
        ]);
    }

    public function test_customer_must_verify_new_whatsapp_number_before_profile_update(): void
    {
        config()->set('app.debug', true);
        Http::fake();

        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628111111111',
        ]);
        Sanctum::actingAs($customer);

        $otpResponse = $this->postJson('/api/customer/profile/phone-change-otp', [
            'whatsapp_number' => '+62 812-3456-789',
        ])->assertOk();
        $otpCode = $otpResponse->json('debug_otp');
        $this->assertIsString($otpCode);

        $this->putJson('/api/customer/profile', [
            'name' => 'Nama Baru',
            'whatsapp_number' => '08123456789',
            'phone_change_otp' => '000000',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('phone_change_otp');

        $this->assertDatabaseHas('customers', [
            'id' => $customer->id,
            'whatsapp_number' => '628111111111',
            'name' => 'Pelanggan',
        ]);

        $this->putJson('/api/customer/profile', [
            'name' => 'Nama Baru',
            'whatsapp_number' => '08123456789',
            'phone_change_otp' => $otpCode,
        ])
            ->assertOk()
            ->assertJsonPath('customer.name', 'Nama Baru')
            ->assertJsonPath('customer.whatsapp_number', '628123456789')
            ->assertJsonMissingPath('customer.phone_change_otp_code');

        $this->assertDatabaseHas('customers', [
            'id' => $customer->id,
            'whatsapp_number' => '628123456789',
            'pending_whatsapp_number' => null,
            'phone_change_otp_code' => null,
        ]);
    }

    public function test_phone_change_otp_is_bound_to_the_requested_new_number(): void
    {
        config()->set('app.debug', true);
        Http::fake();

        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628111111111',
        ]);
        Sanctum::actingAs($customer);

        $otpCode = $this->postJson('/api/customer/profile/phone-change-otp', [
            'whatsapp_number' => '08123456789',
        ])->assertOk()->json('debug_otp');

        $this->putJson('/api/customer/profile', [
            'name' => 'Nama Baru',
            'whatsapp_number' => '08129876543',
            'phone_change_otp' => $otpCode,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('whatsapp_number');

        $this->assertDatabaseHas('customers', [
            'id' => $customer->id,
            'whatsapp_number' => '628111111111',
            'name' => 'Pelanggan',
        ]);
    }

    public function test_customer_can_add_and_edit_multiple_owned_vehicles(): void
    {
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628123456789',
        ]);
        Vehicle::create([
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'brand_model' => 'Mobil Lama',
        ]);
        Sanctum::actingAs($customer);

        $created = $this->postJson('/api/customer/vehicles', [
            'plate_number' => 'ab 5678 ef',
            'brand_model' => 'Mobil Kedua',
            'year' => 2021,
            'transmission' => 'MT',
        ])
            ->assertCreated()
            ->assertJsonCount(2, 'customer.vehicles')
            ->assertJsonPath('customer.vehicles.1.plate_number', 'AB 5678 EF')
            ->assertJsonPath('customer.vehicles.1.brand_model', 'Mobil Kedua')
            ->assertJsonPath('customer.vehicles.1.year', 2021)
            ->assertJsonPath('customer.vehicles.1.transmission', 'MT');

        $newVehicleId = $created->json('customer.vehicles.1.id');

        $this->putJson("/api/customer/vehicles/{$newVehicleId}", [
            'plate_number' => 'AB 5678 EF',
            'brand_model' => 'Mobil Kedua Facelift',
            'year' => 2022,
            'transmission' => 'CVT',
        ])
            ->assertOk()
            ->assertJsonPath('customer.vehicles.1.brand_model', 'Mobil Kedua Facelift')
            ->assertJsonPath('customer.vehicles.1.year', 2022)
            ->assertJsonPath('customer.vehicles.1.transmission', 'CVT');

        $this->assertDatabaseHas('vehicles', [
            'id' => $newVehicleId,
            'customer_id' => $customer->id,
            'brand_model' => 'Mobil Kedua Facelift',
            'year' => 2022,
            'transmission' => 'CVT',
        ]);
    }

    public function test_customer_cannot_edit_another_customers_vehicle(): void
    {
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628123456789',
        ]);
        $otherCustomer = Customer::create([
            'name' => 'Pelanggan Lain',
            'whatsapp_number' => '628987654321',
        ]);
        $vehicle = Vehicle::create([
            'customer_id' => $otherCustomer->id,
            'plate_number' => 'AB 9876 GH',
            'brand_model' => 'Mobil Orang Lain',
        ]);
        Sanctum::actingAs($customer);

        $this->putJson("/api/customer/vehicles/{$vehicle->id}", [
            'plate_number' => 'AB 9876 GH',
            'brand_model' => 'Tidak boleh diubah',
        ])->assertNotFound();

        $this->assertDatabaseHas('vehicles', [
            'id' => $vehicle->id,
            'customer_id' => $otherCustomer->id,
            'brand_model' => 'Mobil Orang Lain',
        ]);
    }

    public function test_customer_cannot_register_a_vehicle_plate_that_already_exists(): void
    {
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628123456789',
        ]);
        Vehicle::create([
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'brand_model' => 'Mobil Pertama',
        ]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/customer/vehicles', [
            'plate_number' => 'ab 1234 cd',
            'brand_model' => 'Mobil Duplikat',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('plate_number');
    }
}
