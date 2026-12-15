<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('service_orders')
            ->whereNotIn('status', ['COMPLETED', 'CANCELLED'])
            ->orderBy('id')
            ->chunkById(100, function ($orders): void {
                foreach ($orders as $order) {
                    $itemsTotal = 0;
                    $items = DB::table('order_items')
                        ->where('service_order_id', $order->id)
                        ->get();

                    foreach ($items as $item) {
                        $unitPrice = $item->price > 0 ? $item->price : ($item->cost ?? 0);
                        $subtotal = round((float) $unitPrice * (int) $item->quantity, 2);
                        $itemsTotal += $subtotal;

                        DB::table('order_items')
                            ->where('id', $item->id)
                            ->update(['subtotal' => number_format($subtotal, 2, '.', '')]);
                    }

                    $extraCost = (float) ($order->additional_cost ?? $order->difficulty_surcharge ?? 0);
                    DB::table('service_orders')
                        ->where('id', $order->id)
                        ->update([
                            'total_amount' => number_format(round($itemsTotal + $extraCost, 2), 2, '.', ''),
                        ]);
                }
            });
    }

    public function down(): void
    {
    }
};
