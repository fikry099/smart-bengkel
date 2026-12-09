<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\RetailSale;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RetailSalesTest extends TestCase
{
    use RefreshDatabase;

    public function test_cash_sale_records_snapshot_items_deducts_stock_and_returns_change(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $brakePad = $this->createSparepart('SALE-BRAKE', 'Kampas Rem', 50000, 100000, 10);
        $filter = $this->createSparepart('SALE-FILTER', 'Filter Oli', 20000, 50000, 5);

        $this->postJson('/api/retail-sales', [
            'customer_name' => 'Pembeli Retail',
            'payment_method' => 'CASH',
            'amount_received' => 300000,
            'items' => [
                ['product_id' => $brakePad->id, 'quantity' => 2],
                ['product_id' => $filter->id, 'quantity' => 1],
            ],
        ])->assertCreated()
            ->assertJsonPath('sale.total_amount', '250000.00')
            ->assertJsonPath('sale.amount_received', '300000.00')
            ->assertJsonPath('sale.change_amount', '50000.00')
            ->assertJsonPath('sale.customer_name', 'Pembeli Retail')
            ->assertJsonCount(2, 'sale.items');

        $this->assertSame(8, $brakePad->fresh()->stock);
        $this->assertSame(4, $filter->fresh()->stock);
        $this->assertDatabaseHas('retail_sale_items', [
            'product_id' => $brakePad->id,
            'product_sku' => 'SALE-BRAKE',
            'product_name' => 'Kampas Rem',
            'quantity' => 2,
            'unit_price' => 100000,
            'unit_cost' => 50000,
            'subtotal' => 200000,
        ]);
        $this->assertDatabaseHas('retail_sales', [
            'payment_method' => 'CASH',
            'total_amount' => 250000,
        ]);
    }

    public function test_invalid_payment_or_insufficient_stock_does_not_create_sale_or_change_stock(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $product = $this->createSparepart('SALE-STOCK', 'Oli Mesin', 40000, 80000, 2);

        $this->postJson('/api/retail-sales', [
            'payment_method' => 'CASH',
            'amount_received' => 79999,
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('amount_received');

        $this->postJson('/api/retail-sales', [
            'payment_method' => 'TRANSFER',
            'amount_received' => 80000,
            'items' => [['product_id' => $product->id, 'quantity' => 3]],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('items');

        $this->assertSame(0, RetailSale::count());
        $this->assertSame(2, $product->fresh()->stock);
    }

    public function test_only_active_spareparts_can_be_sold(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $service = Product::create([
            'sku' => 'SALE-SERVICE',
            'name' => 'Tune Up',
            'type' => 'service',
            'cost_price' => 0,
            'selling_price' => 100000,
            'stock' => 0,
        ]);
        $inactivePart = $this->createSparepart('SALE-INACTIVE', 'Kampas Kopling', 10000, 20000, 2);
        $inactivePart->update(['is_active' => false]);

        foreach ([$service, $inactivePart] as $product) {
            $this->postJson('/api/retail-sales', [
                'payment_method' => 'CASH',
                'amount_received' => 100000,
                'items' => [['product_id' => $product->id, 'quantity' => 1]],
            ])->assertUnprocessable()
                ->assertJsonValidationErrors('items');
        }

        $this->assertSame(0, RetailSale::count());
    }

    public function test_admin_can_list_completed_retail_sales_with_items(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $product = $this->createSparepart('SALE-LIST', 'Busi', 10000, 20000, 3);
        $sale = RetailSale::create([
            'sale_code' => 'POS-TEST-1',
            'customer_name' => null,
            'total_amount' => 20000,
            'payment_method' => 'QRIS',
            'amount_received' => 20000,
            'change_amount' => 0,
            'paid_at' => now(),
        ]);
        $sale->items()->create([
            'product_id' => $product->id,
            'product_sku' => $product->sku,
            'product_name' => $product->name,
            'quantity' => 1,
            'unit_price' => 20000,
            'unit_cost' => 10000,
            'subtotal' => 20000,
        ]);

        $this->getJson('/api/retail-sales?per_page=5')
            ->assertOk()
            ->assertJsonPath('sales.0.sale_code', 'POS-TEST-1')
            ->assertJsonPath('sales.0.items.0.product_name', 'Busi')
            ->assertJsonPath('sales.0.items.0.quantity', 1);
    }

    private function createSparepart(
        string $sku,
        string $name,
        int $cost,
        int $price,
        int $stock
    ): Product {
        return Product::create([
            'sku' => $sku,
            'name' => $name,
            'type' => 'sparepart',
            'cost_price' => $cost,
            'selling_price' => $price,
            'stock' => $stock,
            'is_active' => true,
        ]);
    }
}
