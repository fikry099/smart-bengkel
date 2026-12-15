<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\ServiceOrder;
use App\Models\User;
use Carbon\Carbon;
use Database\Seeders\WorkshopReminderDemoSeeder;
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

    public function test_history_date_range_filters_before_pagination(): void
    {
        Sanctum::actingAs(User::factory()->create());

        foreach ([
            ['code' => 'BEFORE-RANGE', 'created_at' => '2025-11-30 23:59:59'],
            ['code' => 'RANGE-START', 'created_at' => '2025-12-01 00:00:00'],
            ['code' => 'RANGE-END', 'created_at' => '2025-12-31 23:59:59'],
            ['code' => 'AFTER-RANGE', 'created_at' => '2026-01-01 00:00:00'],
        ] as $orderData) {
            $order = ServiceOrder::create([
                'order_code' => $orderData['code'],
                'plate_number' => 'AB 1234 CD',
                'initial_complaint' => 'Servis rutin',
                'status' => 'COMPLETED',
            ]);
            $order->forceFill([
                'created_at' => $orderData['created_at'],
                'updated_at' => $orderData['created_at'],
            ])->save();
        }

        $this->getJson('/api/workshop/orders/history?date_from=2025-12-01&date_to=2025-12-31&page=2&per_page=1')
            ->assertOk()
            ->assertJsonPath('orders.0.order_code', 'RANGE-START')
            ->assertJsonPath('pagination.current_page', 2)
            ->assertJsonPath('pagination.last_page', 2)
            ->assertJsonPath('pagination.total', 2);
    }

    public function test_reminder_filter_returns_only_completed_orders_older_than_180_days(): void
    {
        Sanctum::actingAs(User::factory()->create());
        Carbon::setTestNow('2026-12-15 12:00:00');

        try {
            foreach ([
                ['code' => 'OLDEST', 'status' => 'COMPLETED', 'created_at' => '2026-05-01 09:00:00'],
                ['code' => 'DUE', 'status' => 'COMPLETED', 'created_at' => '2026-06-18 11:59:59'],
                ['code' => 'BOUNDARY', 'status' => 'COMPLETED', 'created_at' => '2026-06-18 12:00:00'],
                ['code' => 'CANCELLED', 'status' => 'CANCELLED', 'created_at' => '2026-05-01 08:00:00'],
            ] as $orderData) {
                $order = ServiceOrder::create([
                    'order_code' => $orderData['code'],
                    'plate_number' => 'AB 1234 CD',
                    'initial_complaint' => 'Servis berkala',
                    'status' => $orderData['status'],
                ]);
                $order->forceFill([
                    'created_at' => $orderData['created_at'],
                    'updated_at' => $orderData['created_at'],
                ])->save();
            }

            $this->getJson('/api/workshop/orders/history?reminder_due=1&per_page=10')
                ->assertOk()
                ->assertJsonCount(2, 'orders')
                ->assertJsonPath('orders.0.order_code', 'OLDEST')
                ->assertJsonPath('orders.1.order_code', 'DUE')
                ->assertJsonPath('pagination.total', 2);
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_reminder_demo_seeder_is_repeatable_and_populates_the_reminder_filter(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->seed(WorkshopReminderDemoSeeder::class);
        $this->seed(WorkshopReminderDemoSeeder::class);

        $this->getJson('/api/workshop/orders/history?reminder_due=1&per_page=10')
            ->assertOk()
            ->assertJsonCount(2, 'orders')
            ->assertJsonPath('orders.0.order_code', 'DEMO-REMINDER-01')
            ->assertJsonPath('orders.1.order_code', 'DEMO-REMINDER-02')
            ->assertJsonPath('pagination.total', 2);
    }
}
