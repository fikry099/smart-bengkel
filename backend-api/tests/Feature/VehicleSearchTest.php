<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class VehicleSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_exact_plate_search_returns_customer_details_and_service_history(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628123456789',
            'address' => 'Jl. Merdeka',
        ]);
        $vehicle = Vehicle::create([
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'brand_model' => 'Mobil',
            'year' => 2020,
            'transmission' => 'CVT',
        ]);
        ServiceOrder::create([
            'order_code' => 'HISTORY-ORDER',
            'vehicle_id' => $vehicle->id,
            'customer_id' => $customer->id,
            'plate_number' => $vehicle->plate_number,
            'initial_complaint' => 'Mesin bergetar',
            'status' => 'COMPLETED',
        ]);

        $this->getJson('/api/vehicles/search/AB%201234%20CD')
            ->assertOk()
            ->assertJsonPath('found', true)
            ->assertJsonPath('vehicle.year', 2020)
            ->assertJsonPath('vehicle.transmission', 'CVT')
            ->assertJsonPath('vehicle.customer.name', 'Pelanggan')
            ->assertJsonPath('vehicle.customer.customer_code', 'P-'.str_pad((string) $customer->id, 6, '0', STR_PAD_LEFT))
            ->assertJsonPath('history.0.order_code', 'HISTORY-ORDER');
    }

    public function test_plate_search_does_not_match_a_partial_plate_number(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628123456789',
        ]);
        Vehicle::create([
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'brand_model' => 'Mobil',
        ]);

        $this->getJson('/api/vehicles/search/AB%201234')
            ->assertNotFound()
            ->assertJsonPath('found', false);
    }

    public function test_plate_search_finds_history_even_when_the_vehicle_record_is_missing(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $customer = Customer::create([
            'name' => 'Pelanggan',
            'whatsapp_number' => '628123456789',
        ]);
        ServiceOrder::create([
            'order_code' => 'LEGACY-HISTORY-ORDER',
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'initial_complaint' => 'Mesin bergetar',
            'status' => 'COMPLETED',
        ]);

        $this->getJson('/api/vehicles/search/AB%201234%20CD')
            ->assertOk()
            ->assertJsonPath('found', true)
            ->assertJsonPath('vehicle.customer.name', 'Pelanggan')
            ->assertJsonPath('history.0.order_code', 'LEGACY-HISTORY-ORDER');
    }
}
