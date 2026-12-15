<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductLowStockFilterTest extends TestCase
{
    use RefreshDatabase;

    public function test_low_stock_filter_returns_only_the_requested_sparepart_stock_rows(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->createProduct('LOW-1', 'A Filter', 'sparepart', 1, 4);
        $this->createProduct('LOW-2', 'B Filter', 'sparepart', 0, 3);
        $this->createProduct('NORMAL', 'C Filter', 'sparepart', 10, 4);
        $this->createProduct('SERVICE', 'D Service', 'service', 0, 0);

        $this->getJson('/api/products?type=sparepart&low_stock=1&per_page=1')
            ->assertOk()
            ->assertJsonPath('stats.low_stock_count', 2)
            ->assertJsonPath('pagination.total', 2)
            ->assertJsonCount(1, 'products')
            ->assertJsonPath('products.0.sku', 'LOW-2');
    }

    public function test_dashboard_product_summary_returns_only_the_ten_most_urgent_low_stock_items(): void
    {
        Sanctum::actingAs(User::factory()->create());

        foreach (range(1, 12) as $number) {
            $this->createProduct(
                "DASH-LOW-{$number}",
                sprintf('Low stock %02d', $number),
                'sparepart',
                $number % 2,
                4
            );
        }

        $this->getJson('/api/products?dashboard=1')
            ->assertOk()
            ->assertJsonPath('stats.low_stock_count', 12)
            ->assertJsonCount(10, 'products')
            ->assertJsonMissingPath('pagination')
            ->assertJsonPath('products.0.stock', 0);
    }

    private function createProduct(
        string $sku,
        string $name,
        string $type,
        int $stock,
        int $minStock
    ): Product {
        return Product::create([
            'sku' => $sku,
            'name' => $name,
            'type' => $type,
            'cost_price' => 1000,
            'selling_price' => 1500,
            'stock' => $stock,
            'min_stock' => $minStock,
        ]);
    }
}
