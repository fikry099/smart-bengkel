<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\ServiceOrder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WorkshopHistoryPaginationTest extends TestCase
{
    use RefreshDatabase;

    public function test_history_endpoint_returns_only_the_requested_page_of_closed_orders(): void
    {
        Sanctum::actingAs(User::factory()->create());

        foreach (range(1, 25) as $number) {
            ServiceOrder::create([
                'order_code' => "HISTORY-{$number}",
                'plate_number' => "AB {$number} CD",
                'initial_complaint' => 'Servis rutin',
                'status' => 'COMPLETED',
                'total_amount' => 100000,
            ]);
        }
        ServiceOrder::create([
            'order_code' => 'ACTIVE-ORDER',
            'plate_number' => 'AB ACTIVE CD',
            'initial_complaint' => 'Sedang dikerjakan',
            'status' => 'IN_PROGRESS',
        ]);

        $this->getJson('/api/workshop/orders/history?page=2&per_page=10')
            ->assertOk()
            ->assertJsonCount(10, 'orders')
            ->assertJsonPath('pagination.current_page', 2)
            ->assertJsonPath('pagination.last_page', 3)
            ->assertJsonPath('pagination.per_page', 10)
            ->assertJsonPath('pagination.total', 25);
    }

    public function test_history_search_filters_orders_on_the_server(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $customer = Customer::create([
            'name' => 'Pelanggan Riwayat',
            'whatsapp_number' => '628123456789',
        ]);
        ServiceOrder::create([
            'order_code' => 'MATCH-ORDER',
            'customer_id' => $customer->id,
            'plate_number' => 'AB 1234 CD',
            'initial_complaint' => 'Servis rutin',
            'status' => 'COMPLETED',
        ]);
        ServiceOrder::create([
            'order_code' => 'OTHER-ORDER',
            'plate_number' => 'XY 9876 ZW',
            'initial_complaint' => 'Servis rutin',
            'status' => 'COMPLETED',
        ]);

        $this->getJson('/api/workshop/orders/history?search=pelanggan%20riwayat')
            ->assertOk()
            ->assertJsonCount(1, 'orders')
            ->assertJsonPath('orders.0.order_code', 'MATCH-ORDER')
            ->assertJsonPath('pagination.total', 1);
    }
}
