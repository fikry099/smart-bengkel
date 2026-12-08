<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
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

        $totalIncome = (clone $paidOrders)->sum('total_amount');
        $totalHpp = DB::table('order_items')
            ->join('service_orders', 'service_orders.id', '=', 'order_items.service_order_id')
            ->join('products', 'products.id', '=', 'order_items.product_id')
            ->where('service_orders.status', 'COMPLETED')
            ->whereNotNull('service_orders.paid_at')
            ->whereNotNull('service_orders.payment_method')
            ->where('order_items.item_type', 'sparepart')
            ->sum(DB::raw('products.cost_price * order_items.quantity'));
        $totalExpenses = Expense::sum('amount');

        $payments = (clone $paidOrders)
            ->select([
                'id',
                'order_code',
                'plate_number',
                'total_amount',
                'payment_method',
                'amount_received',
                'change_amount',
                'paid_at',
            ])
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->paginate(
                $validated['payments_per_page'] ?? 10,
                ['*'],
                'payments_page',
                $validated['payments_page'] ?? 1
            );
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
