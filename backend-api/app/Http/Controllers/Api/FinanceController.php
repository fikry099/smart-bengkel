<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\RetailSale;
use App\Models\ServiceOrder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FinanceController extends Controller
{
    public function report(Request $request)
    {
        $validated = $request->validate([
            'expenses_page' => 'nullable|integer|min:1',
            'expenses_per_page' => 'nullable|integer|min:1|max:100',
            'payments_page' => 'nullable|integer|min:1',
            'payments_per_page' => 'nullable|integer|min:1|max:100',
        ]);

        $summary = $this->calculateSummary();
        $paidOrders = $this->paidOrdersQuery();

        $workshopPayments = (clone $paidOrders)->selectRaw(
            "id, order_code as transaction_code, plate_number as detail, 'SERVICE' as transaction_type, total_amount, payment_method, amount_received, change_amount, paid_at"
        );
        $retailPayments = RetailSale::query()->selectRaw(
            "id, sale_code as transaction_code, customer_name as detail, 'SPAREPART' as transaction_type, total_amount, payment_method, amount_received, change_amount, paid_at"
        );
        $payments = DB::query()
            ->fromSub($workshopPayments->unionAll($retailPayments), 'payments')
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->paginate(
                $validated['payments_per_page'] ?? 10,
                ['*'],
                'payments_page',
                $validated['payments_page'] ?? 1
            );
        $payments->getCollection()->transform(static function ($payment) {
            $payment->total_amount = number_format((float) $payment->total_amount, 2, '.', '');
            $payment->amount_received = number_format((float) $payment->amount_received, 2, '.', '');
            $payment->change_amount = number_format((float) $payment->change_amount, 2, '.', '');

            return $payment;
        });
        $expenses = Expense::query()
            ->orderByDesc('expense_date')
            ->orderByDesc('id')
            ->paginate(
                $validated['expenses_per_page'] ?? 10,
                ['*'],
                'expenses_page',
                $validated['expenses_page'] ?? 1
            );

        return response()->json([
            'summary' => $summary,
            'payments' => $payments->items(),
            'payments_pagination' => [
                'current_page' => $payments->currentPage(),
                'last_page' => $payments->lastPage(),
                'per_page' => $payments->perPage(),
                'total' => $payments->total(),
                'from' => $payments->firstItem(),
                'to' => $payments->lastItem(),
            ],
            'expenses' => $expenses->items(),
            'expenses_pagination' => [
                'current_page' => $expenses->currentPage(),
                'last_page' => $expenses->lastPage(),
                'per_page' => $expenses->perPage(),
                'total' => $expenses->total(),
                'from' => $expenses->firstItem(),
                'to' => $expenses->lastItem(),
            ],
        ]);
    }

    public function exportData()
    {
        $orders = $this->paidOrdersQuery()
            ->with(['customer:id,name', 'items.product.category'])
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->get();
        $retailSales = RetailSale::query()
            ->with(['items.product.category'])
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->get();

        $payments = [];
        foreach ($orders as $order) {
            $oilAmount = 0;
            $sparepartAmount = 0;

            foreach ($order->items as $item) {
                $itemAmount = (float) ($item->subtotal ?: ((float) $item->price * (int) $item->quantity));
                $isOil = str_contains(
                    mb_strtolower($item->product?->category?->name ?? ''),
                    'oli'
                );

                if ($item->item_type === 'sparepart' && $isOil) {
                    $oilAmount += $itemAmount;
                } elseif ($item->item_type === 'sparepart') {
                    $sparepartAmount += $itemAmount;
                }
            }

            $jasaAmount = max(0, (float) $order->total_amount - $sparepartAmount - $oilAmount);
            $payments[] = [
                'id' => $order->id,
                'transaction_code' => $order->order_code,
                'transaction_type' => 'SERVICE',
                'customer_name' => $order->customer?->name,
                'detail' => $order->plate_number,
                'jasa_amount' => round($jasaAmount, 2),
                'sparepart_amount' => round($sparepartAmount, 2),
                'oil_amount' => round($oilAmount, 2),
                'payment_method' => $order->payment_method,
                'paid_at' => $order->paid_at->toIso8601String(),
            ];
        }

        foreach ($retailSales as $sale) {
            $oilAmount = 0;
            foreach ($sale->items as $item) {
                $isOil = str_contains(
                    mb_strtolower($item->product?->category?->name ?? ''),
                    'oli'
                );
                if ($isOil) {
                    $oilAmount += (float) $item->subtotal;
                }
            }

            $payments[] = [
                'id' => $sale->id,
                'transaction_code' => $sale->sale_code,
                'transaction_type' => 'SPAREPART',
                'customer_name' => $sale->customer_name,
                'detail' => $sale->customer_name,
                'jasa_amount' => 0,
                'sparepart_amount' => round(max(0, (float) $sale->total_amount - $oilAmount), 2),
                'oil_amount' => round($oilAmount, 2),
                'payment_method' => $sale->payment_method,
                'paid_at' => $sale->paid_at->toIso8601String(),
            ];
        }

        usort($payments, static function (array $left, array $right): int {
            $dateComparison = strcmp($right['paid_at'], $left['paid_at']);
            return $dateComparison !== 0
                ? $dateComparison
                : $right['id'] <=> $left['id'];
        });

        return response()->json([
            'summary' => $this->calculateSummary(),
            'payments' => $payments,
            'expenses' => Expense::query()
                ->orderByDesc('expense_date')
                ->orderByDesc('id')
                ->get(),
        ]);
    }

    private function paidOrdersQuery()
    {
        return ServiceOrder::query()
            ->where('status', 'COMPLETED')
            ->whereNotNull('paid_at')
            ->whereNotNull('payment_method');
    }

    private function calculateSummary(): array
    {
        $paidOrders = $this->paidOrdersQuery();
        $totalServiceIncome = (float) (clone $paidOrders)->sum('total_amount');
        $totalRetailIncome = (float) RetailSale::sum('total_amount');
        $totalIncome = $totalServiceIncome + $totalRetailIncome;

        $totalServiceHpp = (float) DB::table('order_items')
            ->join('service_orders', 'service_orders.id', '=', 'order_items.service_order_id')
            ->join('products', 'products.id', '=', 'order_items.product_id')
            ->where('service_orders.status', 'COMPLETED')
            ->whereNotNull('service_orders.paid_at')
            ->whereNotNull('service_orders.payment_method')
            ->where('order_items.item_type', 'sparepart')
            ->sum(DB::raw('products.cost_price * order_items.quantity'));
        $totalRetailHpp = (float) DB::table('retail_sale_items')
            ->sum(DB::raw('unit_cost * quantity'));
        $totalHpp = $totalServiceHpp + $totalRetailHpp;
        $totalExpenses = (float) Expense::sum('amount');

        return [
            'total_income' => round($totalIncome, 2),
            'total_service_income' => round($totalServiceIncome, 2),
            'total_retail_income' => round($totalRetailIncome, 2),
            'total_hpp' => round($totalHpp, 2),
            'total_service_hpp' => round($totalServiceHpp, 2),
            'total_retail_hpp' => round($totalRetailHpp, 2),
            'total_expenses' => round($totalExpenses, 2),
            'gross_profit' => round($totalIncome - $totalHpp, 2),
            'net_profit' => round($totalIncome - $totalHpp - $totalExpenses, 2),
        ];
    }

    public function revenueTrend(Request $request)
    {
        $validated = $request->validate([
            'from_date' => ['required', 'date_format:Y-m-d'],
            'to_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:from_date'],
        ]);

        $start = $validated['from_date'].' 00:00:00';
        $end = $validated['to_date'].' 23:59:59';
        $workshopIncome = ServiceOrder::query()
            ->where('status', 'COMPLETED')
            ->whereNotNull('payment_method')
            ->whereBetween('paid_at', [$start, $end])
            ->selectRaw('DATE(paid_at) as paid_date, SUM(total_amount) as amount')
            ->groupByRaw('DATE(paid_at)');
        $retailIncome = RetailSale::query()
            ->whereBetween('paid_at', [$start, $end])
            ->selectRaw('DATE(paid_at) as paid_date, SUM(total_amount) as amount')
            ->groupByRaw('DATE(paid_at)');

        $dailyIncome = DB::query()
            ->fromSub($workshopIncome->unionAll($retailIncome), 'income')
            ->selectRaw('paid_date, SUM(amount) as total')
            ->groupBy('paid_date')
            ->orderBy('paid_date')
            ->get();

        return response()->json([
            'daily_revenue' => $dailyIncome,
        ]);
    }

    public function storeExpense(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'category' => 'nullable|string|max:100',
            'amount' => 'required|numeric|min:0.01|max:9999999999.99',
            'expense_date' => 'required|date',
            'notes' => 'nullable|string|max:2000',
        ]);

        $expense = Expense::create($validated);

        return response()->json([
            'message' => 'Pengeluaran berhasil dicatat.',
            'expense' => $expense,
        ], 201);
    }
}
