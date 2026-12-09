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

        $paidOrders = ServiceOrder::query()
            ->where('status', 'COMPLETED')
            ->whereNotNull('paid_at')
            ->whereNotNull('payment_method');

        $totalServiceIncome = (clone $paidOrders)->sum('total_amount');
        $totalRetailIncome = RetailSale::sum('total_amount');
        $totalIncome = (float) $totalServiceIncome + (float) $totalRetailIncome;
        $totalHpp = DB::table('order_items')
            ->join('service_orders', 'service_orders.id', '=', 'order_items.service_order_id')
            ->join('products', 'products.id', '=', 'order_items.product_id')
            ->where('service_orders.status', 'COMPLETED')
            ->whereNotNull('service_orders.paid_at')
            ->whereNotNull('service_orders.payment_method')
            ->where('order_items.item_type', 'sparepart')
            ->sum(DB::raw('products.cost_price * order_items.quantity'));
        $totalRetailHpp = DB::table('retail_sale_items')
            ->sum(DB::raw('unit_cost * quantity'));
        $totalHpp = (float) $totalHpp + (float) $totalRetailHpp;
        $totalExpenses = Expense::sum('amount');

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
            'summary' => [
                'total_income' => round((float) $totalIncome, 2),
                'total_hpp' => round((float) $totalHpp, 2),
                'total_expenses' => round((float) $totalExpenses, 2),
                'gross_profit' => round((float) $totalIncome - (float) $totalHpp, 2),
                'net_profit' => round((float) $totalIncome - (float) $totalHpp - (float) $totalExpenses, 2),
            ],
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
