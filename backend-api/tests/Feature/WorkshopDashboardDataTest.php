<?php

namespace Tests\Feature;

use App\Models\ServiceOrder;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WorkshopDashboardDataTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_orders_are_limited_to_recent_activity_and_latest_orders(): void
    {
        Sanctum::actingAs(User::factory()->create());
        Carbon::setTestNow('2026-12-15 12:00:00');

        try {
            $oldActiveOrder = $this->createOrder('OLD-ACTIVE', 'IN_PROGRESS', '2025-01-01 09:00:00');

            foreach (range(1, 8) as $number) {
                $this->createOrder(
                    "OLD-CLOSED-{$number}",
                    'COMPLETED',
                    sprintf('2025-02-%02d 09:00:00', $number)
                );
            }

            $recentOrder = $this->createOrder('RECENT-CHECK-IN', 'COMPLETED', '2026-12-10 09:00:00');
            $recentPayment = $this->createOrder('RECENT-PAYMENT', 'COMPLETED', '2025-01-02 09:00:00');
            $recentPayment->forceFill(['paid_at' => '2026-12-14 10:00:00'])->save();

            $this->getJson('/api/workshop/orders?dashboard=1')
                ->assertOk()
                ->assertJsonPath('status_counts.IN_PROGRESS', 1)
                ->assertJsonFragment(['order_code' => $recentOrder->order_code])
                ->assertJsonFragment(['order_code' => $recentPayment->order_code])
                ->assertJsonMissing(['order_code' => $oldActiveOrder->order_code])
                ->assertJsonCount(8, 'orders');
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_notification_query_only_returns_actionable_orders_and_caps_the_list(): void
    {
        Sanctum::actingAs(User::factory()->create());

        foreach (range(1, 11) as $number) {
            $this->createOrder("NOTIFY-{$number}", 'QUEUED', now()->toDateTimeString());
        }
        $this->createOrder('NOTIFY-IN-PROGRESS', 'IN_PROGRESS', now()->toDateTimeString());
        $this->createOrder('NOTIFY-COMPLETED', 'COMPLETED', now()->toDateTimeString());

        $this->getJson('/api/workshop/orders?notifications=1')
            ->assertOk()
            ->assertJsonPath('notification_count', 11)
            ->assertJsonCount(10, 'orders')
            ->assertJsonMissing(['order_code' => 'NOTIFY-IN-PROGRESS'])
            ->assertJsonMissing(['order_code' => 'NOTIFY-COMPLETED']);
    }

    public function test_workshop_stage_query_limits_rows_but_keeps_global_stage_counts(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $diagnosisOrder = $this->createOrder('STAGE-DIAGNOSIS', 'QUEUED', now()->toDateTimeString());
        $this->createOrder('STAGE-IN-PROGRESS', 'IN_PROGRESS', now()->toDateTimeString());
        $this->createOrder('STAGE-COMPLETED', 'COMPLETED', now()->toDateTimeString());

        $this->getJson('/api/workshop/orders?stage=diagnosis')
            ->assertOk()
            ->assertJsonCount(1, 'orders')
            ->assertJsonPath('orders.0.id', $diagnosisOrder->id)
            ->assertJsonPath('status_counts.QUEUED', 1)
            ->assertJsonPath('status_counts.IN_PROGRESS', 1)
            ->assertJsonPath('status_counts.COMPLETED', 1);
    }

    private function createOrder(string $orderCode, string $status, string $createdAt): ServiceOrder
    {
        $order = ServiceOrder::create([
            'order_code' => $orderCode,
            'plate_number' => 'AB 1234 CD',
            'initial_complaint' => 'Servis rutin',
            'status' => $status,
        ]);
        $order->forceFill([
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ])->save();

        return $order;
    }
}
