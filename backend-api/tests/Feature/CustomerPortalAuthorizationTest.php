<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\ServiceOrder;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CustomerPortalAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_cannot_access_admin_workshop_routes(): void
    {
        Sanctum::actingAs(Customer::create([
            'name' => 'Customer',
            'whatsapp_number' => '628123456789',
        ]));

        $this->getJson('/api/workshop/orders')->assertForbidden();
    }

    public function test_admin_cannot_access_customer_portal_routes(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/customer/active-service')->assertForbidden();
    }

    public function test_customer_portal_only_returns_orders_owned_by_authenticated_customer(): void
    {
        $customer = Customer::create([
            'name' => 'Customer',
            'whatsapp_number' => '628123456789',
        ]);
        $otherCustomer = Customer::create([
            'name' => 'Other Customer',
            'whatsapp_number' => '628987654321',
        ]);
        $firstVehicle = Vehicle::create([
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'brand_model' => 'Mobil Pertama',
        ]);
        $secondVehicle = Vehicle::create([
            'customer_id' => $customer->id,
            'plate_number' => 'AB 5678 EF',
            'brand_model' => 'Mobil Kedua',
        ]);
        $otherVehicle = Vehicle::create([
            'customer_id' => $otherCustomer->id,
            'plate_number' => 'AB 9999 ZZ',
            'brand_model' => 'Mobil Pelanggan Lain',
        ]);

        ServiceOrder::create([
            'order_code' => 'OWN-QUEUED',
            'customer_id' => $customer->id,
            'vehicle_id' => $firstVehicle->id,
            'plate_number' => $firstVehicle->plate_number,
            'initial_complaint' => 'Servis mobil pertama',
            'status' => 'QUEUED',
        ]);
        ServiceOrder::create([
            'order_code' => 'OWN-READY',
            'customer_id' => $customer->id,
            'vehicle_id' => $secondVehicle->id,
            'plate_number' => $secondVehicle->plate_number,
            'initial_complaint' => 'Servis mobil kedua',
            'status' => 'READY_FOR_PICKUP',
        ]);
        ServiceOrder::create([
            'order_code' => 'OWN-LEGACY',
            'vehicle_id' => $firstVehicle->id,
            'plate_number' => $firstVehicle->plate_number,
            'initial_complaint' => 'Order lama yang tertaut melalui kendaraan',
            'status' => 'INSPECTING',
        ]);
        ServiceOrder::create([
            'order_code' => 'OWN-COMPLETED',
            'customer_id' => $customer->id,
            'vehicle_id' => $firstVehicle->id,
            'plate_number' => $firstVehicle->plate_number,
            'initial_complaint' => 'Servis selesai',
            'status' => 'COMPLETED',
        ]);
        ServiceOrder::create([
            'order_code' => 'OWN-CANCELLED',
            'customer_id' => $customer->id,
            'vehicle_id' => $secondVehicle->id,
            'plate_number' => $secondVehicle->plate_number,
            'initial_complaint' => 'Servis dibatalkan',
            'status' => 'CANCELLED',
        ]);
        ServiceOrder::create([
            'order_code' => 'OTHER-ORDER',
            'customer_id' => $otherCustomer->id,
            'vehicle_id' => $otherVehicle->id,
            'plate_number' => $otherVehicle->plate_number,
            'initial_complaint' => 'Other order',
            'status' => 'IN_PROGRESS',
        ]);
        ServiceOrder::create([
            'order_code' => 'OTHER-UNLINKED',
            'vehicle_id' => $otherVehicle->id,
            'plate_number' => $otherVehicle->plate_number,
            'initial_complaint' => 'Order kendaraan pelanggan lain',
            'status' => 'IN_PROGRESS',
        ]);

        Sanctum::actingAs($customer);

        $this->getJson('/api/customer/active-service')
            ->assertOk()
            ->assertJsonPath('has_active_service', true)
            ->assertJsonCount(3, 'orders')
            ->assertJsonPath('orders.0.order_code', 'OWN-LEGACY')
            ->assertJsonPath('orders.0.vehicle.id', $firstVehicle->id)
            ->assertJsonPath('orders.1.order_code', 'OWN-READY')
            ->assertJsonPath('orders.1.vehicle.id', $secondVehicle->id)
            ->assertJsonPath('orders.2.order_code', 'OWN-QUEUED')
            ->assertJsonPath('orders.2.vehicle.id', $firstVehicle->id)
            ->assertJsonMissing(['order_code' => 'OWN-COMPLETED'])
            ->assertJsonMissing(['order_code' => 'OWN-CANCELLED'])
            ->assertJsonMissing(['order_code' => 'OTHER-ORDER'])
            ->assertJsonMissing(['order_code' => 'OTHER-UNLINKED']);
    }

    public function test_customer_active_services_returns_an_empty_list_when_only_closed_orders_exist(): void
    {
        $customer = Customer::create([
            'name' => 'Customer',
            'whatsapp_number' => '628123456789',
        ]);
        ServiceOrder::create([
            'order_code' => 'CLOSED-COMPLETED',
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'initial_complaint' => 'Completed order',
            'status' => 'COMPLETED',
        ]);
        ServiceOrder::create([
            'order_code' => 'CLOSED-CANCELLED',
            'customer_id' => $customer->id,
            'plate_number' => 'AB 5678 EF',
            'initial_complaint' => 'Cancelled order',
            'status' => 'CANCELLED',
        ]);

        Sanctum::actingAs($customer);

        $this->getJson('/api/customer/active-service')
            ->assertOk()
            ->assertJsonPath('has_active_service', false)
            ->assertJsonCount(0, 'orders');
    }

    public function test_customer_history_returns_closed_orders_owned_by_authenticated_customer(): void
    {
        $customer = Customer::create([
            'name' => 'Customer',
            'whatsapp_number' => '628123456789',
        ]);
        $otherCustomer = Customer::create([
            'name' => 'Other Customer',
            'whatsapp_number' => '628987654321',
        ]);
        $customerVehicle = Vehicle::create([
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'brand_model' => 'Mobil Customer',
        ]);
        $otherVehicle = Vehicle::create([
            'customer_id' => $otherCustomer->id,
            'plate_number' => 'AB 5678 EF',
            'brand_model' => 'Mobil Pelanggan Lain',
        ]);

        ServiceOrder::create([
            'order_code' => 'OWN-COMPLETED',
            'customer_id' => $customer->id,
            'vehicle_id' => $customerVehicle->id,
            'plate_number' => $customerVehicle->plate_number,
            'initial_complaint' => 'Own completed order',
            'status' => 'COMPLETED',
        ]);
        ServiceOrder::create([
            'order_code' => 'OWN-LEGACY-COMPLETED',
            'vehicle_id' => $customerVehicle->id,
            'plate_number' => $customerVehicle->plate_number,
            'initial_complaint' => 'Legacy completed order',
            'status' => 'COMPLETED',
        ]);
        ServiceOrder::create([
            'order_code' => 'OWN-CANCELLED',
            'customer_id' => $customer->id,
            'vehicle_id' => $customerVehicle->id,
            'plate_number' => $customerVehicle->plate_number,
            'initial_complaint' => 'Cancelled order',
            'status' => 'CANCELLED',
        ]);
        ServiceOrder::create([
            'order_code' => 'OTHER-COMPLETED',
            'customer_id' => $otherCustomer->id,
            'vehicle_id' => $otherVehicle->id,
            'plate_number' => $otherVehicle->plate_number,
            'initial_complaint' => 'Other completed order',
            'status' => 'COMPLETED',
        ]);
        ServiceOrder::create([
            'order_code' => 'OTHER-UNLINKED-COMPLETED',
            'vehicle_id' => $otherVehicle->id,
            'plate_number' => $otherVehicle->plate_number,
            'initial_complaint' => 'Other legacy completed order',
            'status' => 'COMPLETED',
        ]);
        ServiceOrder::create([
            'order_code' => 'OWN-ACTIVE',
            'customer_id' => $customer->id,
            'vehicle_id' => $customerVehicle->id,
            'plate_number' => $customerVehicle->plate_number,
            'initial_complaint' => 'Own active order',
            'status' => 'IN_PROGRESS',
        ]);

        Sanctum::actingAs($customer);

        $this->getJson('/api/customer/history')
            ->assertOk()
            ->assertJsonCount(3, 'history')
            ->assertJsonFragment(['order_code' => 'OWN-COMPLETED'])
            ->assertJsonFragment(['order_code' => 'OWN-LEGACY-COMPLETED'])
            ->assertJsonFragment(['order_code' => 'OWN-CANCELLED'])
            ->assertJsonMissing(['order_code' => 'OTHER-COMPLETED'])
            ->assertJsonMissing(['order_code' => 'OTHER-UNLINKED-COMPLETED'])
            ->assertJsonMissing(['order_code' => 'OWN-ACTIVE']);
    }

    public function test_customer_profile_only_includes_the_authenticated_customers_vehicles(): void
    {
        $customer = Customer::create([
            'name' => 'Customer',
            'whatsapp_number' => '628123456789',
        ]);
        Vehicle::create([
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'brand_model' => 'Mobil Customer',
        ]);

        Sanctum::actingAs($customer);

        $this->getJson('/api/customer/profile')
            ->assertOk()
            ->assertJsonPath('customer.name', 'Customer')
            ->assertJsonPath('customer.vehicles.0.plate_number', 'AB 1234 CD');
    }

    public function test_customer_cannot_submit_estimate_approval_through_the_portal(): void
    {
        Sanctum::actingAs(Customer::create([
            'name' => 'Customer',
            'whatsapp_number' => '628123456789',
        ]));

        $this->postJson('/api/customer/estimate-acc/1', [
            'approved_item_ids' => [],
        ])->assertNotFound();
    }
}
