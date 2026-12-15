<?php

namespace Tests\Feature;

use App\Models\Expense;
use App\Models\Category;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\RetailSale;
use App\Models\ServiceOrder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FinanceReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_report_uses_paid_orders_and_sparepart_cost_for_financial_totals(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $product = Product::create([
            'sku' => 'SP-REPORT-1',
            'name' => 'Kampas Rem',
            'type' => 'sparepart',
            'cost_price' => 50000,
            'selling_price' => 100000,
            'stock' => 10,
        ]);
        $paidOrder = ServiceOrder::create([
            'order_code' => 'ORDER-PAID-1',
            'plate_number' => 'AB 1234 CD',
            'initial_complaint' => 'Servis',
            'status' => 'COMPLETED',
            'total_amount' => 300000,
            'payment_method' => 'CASH',
            'amount_received' => 350000,
            'change_amount' => 50000,
            'paid_at' => now(),
        ]);
        OrderItem::create([
            'service_order_id' => $paidOrder->id,
            'product_id' => $product->id,
            'item_name' => $product->name,
            'item_type' => 'sparepart',
            'price' => 100000,
            'cost' => 100000,
            'quantity' => 2,
        ]);
        ServiceOrder::create([
            'order_code' => 'ORDER-UNPAID-1',
            'plate_number' => 'AB 4321 CD',
            'initial_complaint' => 'Servis belum lunas',
            'status' => 'READY_FOR_PICKUP',
            'total_amount' => 200000,
        ]);
        Expense::create([
            'title' => 'Listrik bengkel',
            'category' => 'Operasional',
            'amount' => 40000,
            'expense_date' => now()->toDateString(),
        ]);

        $this->getJson('/api/finance/report')
            ->assertOk()
            ->assertJsonPath('summary.total_income', 300000)
            ->assertJsonPath('summary.total_hpp', 100000)
            ->assertJsonPath('summary.total_expenses', 40000)
            ->assertJsonPath('summary.gross_profit', 200000)
            ->assertJsonPath('summary.net_profit', 160000)
            ->assertJsonCount(1, 'payments')
            ->assertJsonPath('payments.0.amount_received', '350000.00')
            ->assertJsonCount(1, 'expenses');
    }

    public function test_report_paginates_expenses_and_paid_orders_independently(): void
    {
        Sanctum::actingAs(User::factory()->create());

        foreach (range(1, 25) as $number) {
            ServiceOrder::create([
                'order_code' => "PAGINATED-ORDER-{$number}",
                'plate_number' => "AB {$number} CD",
                'initial_complaint' => 'Servis',
                'status' => 'COMPLETED',
                'total_amount' => 100000,
                'payment_method' => 'CASH',
                'amount_received' => 100000,
                'paid_at' => now()->subMinutes($number),
            ]);
            Expense::create([
                'title' => "Pengeluaran {$number}",
                'amount' => $number * 1000,
                'expense_date' => now()->subDays($number)->toDateString(),
            ]);
        }

        $this->getJson('/api/finance/report?expenses_page=2&expenses_per_page=10&payments_page=3&payments_per_page=5')
            ->assertOk()
            ->assertJsonCount(10, 'expenses')
            ->assertJsonCount(5, 'payments')
            ->assertJsonPath('expenses_pagination.current_page', 2)
            ->assertJsonPath('expenses_pagination.total', 25)
            ->assertJsonPath('payments_pagination.current_page', 3)
            ->assertJsonPath('payments_pagination.per_page', 5)
            ->assertJsonPath('payments_pagination.total', 25);
    }

    public function test_retail_sales_are_included_in_income_hpp_and_payment_history(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $product = Product::create([
            'sku' => 'SP-RETAIL-REPORT',
            'name' => 'Filter Udara',
            'type' => 'sparepart',
            'cost_price' => 60000,
            'selling_price' => 150000,
            'stock' => 10,
        ]);
        $sale = RetailSale::create([
            'sale_code' => 'POS-REPORT-1',
            'customer_name' => 'Pembeli Retail',
            'total_amount' => 300000,
            'payment_method' => 'QRIS',
            'amount_received' => 300000,
            'change_amount' => 0,
            'paid_at' => now(),
        ]);
        $sale->items()->create([
            'product_id' => $product->id,
            'product_sku' => $product->sku,
            'product_name' => $product->name,
            'quantity' => 2,
            'unit_price' => 150000,
            'unit_cost' => 50000,
            'subtotal' => 300000,
        ]);
        $product->update(['cost_price' => 90000]);

        $this->getJson('/api/finance/report')
            ->assertOk()
            ->assertJsonPath('summary.total_income', 300000)
            ->assertJsonPath('summary.total_hpp', 100000)
            ->assertJsonPath('summary.gross_profit', 200000)
            ->assertJsonPath('payments.0.transaction_code', 'POS-REPORT-1')
            ->assertJsonPath('payments.0.transaction_type', 'SPAREPART')
            ->assertJsonPath('payments.0.detail', 'Pembeli Retail');
    }

    public function test_revenue_trend_combines_paid_service_and_retail_revenue_per_day(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $paidAt = now()->setTime(12, 0);
        ServiceOrder::create([
            'order_code' => 'ORDER-TREND-1',
            'plate_number' => 'AB 1234 CD',
            'initial_complaint' => 'Servis',
            'status' => 'COMPLETED',
            'total_amount' => 125000,
            'payment_method' => 'CASH',
            'amount_received' => 125000,
            'paid_at' => $paidAt,
        ]);
        RetailSale::create([
            'sale_code' => 'POS-TREND-1',
            'total_amount' => 75000,
            'payment_method' => 'TRANSFER',
            'amount_received' => 75000,
            'change_amount' => 0,
            'paid_at' => $paidAt,
        ]);
        $date = $paidAt->toDateString();

        $this->getJson("/api/finance/revenue-trend?from_date={$date}&to_date={$date}")
            ->assertOk()
            ->assertJsonPath('daily_revenue.0.paid_date', $date)
            ->assertJsonPath('daily_revenue.0.total', 200000);
    }

    public function test_admin_can_record_an_expense_and_invalid_amount_is_rejected(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/finance/expenses', [
            'title' => 'Pembelian perlengkapan',
            'category' => 'Operasional',
            'amount' => 75000,
            'expense_date' => '2026-11-16',
            'notes' => 'Sarung tangan mekanik',
        ])->assertCreated()
            ->assertJsonPath('expense.title', 'Pembelian perlengkapan')
            ->assertJsonPath('expense.amount', '75000.00')
            ->assertJsonPath('expense.expense_date', '2026-11-16');

        $this->postJson('/api/finance/expenses', [
            'title' => 'Nominal tidak valid',
            'amount' => 0,
            'expense_date' => '2026-11-16',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('amount');
    }

    public function test_export_data_returns_income_breakdown_and_expenses(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $oilCategory = Category::create([
            'name' => 'Oli & Cairan',
            'slug' => 'oli-cairan',
            'is_active' => true,
        ]);
        $oil = Product::create([
            'sku' => 'EXPORT-OIL',
            'name' => 'Oli Mesin',
            'type' => 'sparepart',
            'category_id' => $oilCategory->id,
            'cost_price' => 60000,
            'selling_price' => 100000,
            'stock' => 10,
        ]);
        $order = ServiceOrder::create([
            'order_code' => 'EXPORT-SERVICE',
            'plate_number' => 'AB 1234 CD',
            'initial_complaint' => 'Servis',
            'status' => 'COMPLETED',
            'total_amount' => 400000,
            'payment_method' => 'CASH',
            'amount_received' => 400000,
            'paid_at' => now(),
        ]);
        OrderItem::create([
            'service_order_id' => $order->id,
            'product_id' => $oil->id,
            'item_name' => $oil->name,
            'item_type' => 'sparepart',
            'price' => 100000,
            'cost' => 60000,
            'quantity' => 1,
            'subtotal' => 100000,
        ]);
        Expense::create([
            'title' => 'Biaya listrik',
            'category' => 'Operasional',
            'amount' => 50000,
            'expense_date' => now()->toDateString(),
        ]);

        $this->getJson('/api/finance/export')
            ->assertOk()
            ->assertJsonPath('summary.total_service_income', 400000)
            ->assertJsonPath('payments.0.transaction_code', 'EXPORT-SERVICE')
            ->assertJsonPath('payments.0.jasa_amount', 300000)
            ->assertJsonPath('payments.0.oil_amount', 100000)
            ->assertJsonPath('expenses.0.title', 'Biaya listrik');
    }
}
