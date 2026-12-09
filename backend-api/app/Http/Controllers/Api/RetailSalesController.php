<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\RetailSale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class RetailSalesController extends Controller
{
    private const MAX_AMOUNT_CENTS = 999_999_999_999;

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $sales = RetailSale::query()
            ->with(['items', 'cashier:id,name'])
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->paginate(
                $validated['per_page'] ?? 10,
                ['*'],
                'page',
                $validated['page'] ?? 1
            );

        return response()->json([
            'sales' => $sales->items(),
            'pagination' => [
                'current_page' => $sales->currentPage(),
                'last_page' => $sales->lastPage(),
                'per_page' => $sales->perPage(),
                'total' => $sales->total(),
                'from' => $sales->firstItem(),
                'to' => $sales->lastItem(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => ['nullable', 'string', 'max:255'],
            'payment_method' => ['required', 'in:CASH,TRANSFER,QRIS'],
            'amount_received' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:9999999999.99'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.product_id' => ['required', 'integer', 'distinct', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:2147483647'],
        ]);

        $sale = DB::transaction(function () use ($request, $validated): RetailSale {
            $requestedItems = collect($validated['items']);
            $productIds = $requestedItems
                ->pluck('product_id')
                ->map(static fn ($id): int => (int) $id)
                ->sort()
                ->values();

            $products = Product::query()
                ->whereIn('id', $productIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($products->count() !== $productIds->count()) {
                throw ValidationException::withMessages([
                    'items' => 'Sebagian produk tidak lagi tersedia.',
                ]);
            }

            $totalCents = 0;
            $lineItems = [];

            foreach ($requestedItems as $requestedItem) {
                $product = $products->get((int) $requestedItem['product_id']);
                $quantity = (int) $requestedItem['quantity'];

                if (! $product || $product->type !== 'sparepart' || ! $product->is_active) {
                    throw ValidationException::withMessages([
                        'items' => 'Transaksi hanya dapat menggunakan sparepart yang aktif.',
                    ]);
                }

                if ($product->stock < $quantity) {
                    throw ValidationException::withMessages([
                        'items' => "Stok {$product->name} tidak mencukupi. Stok tersedia: {$product->stock}.",
                    ]);
                }

                $unitPriceCents = $this->toCents($product->selling_price);
                $unitCostCents = $this->toCents($product->cost_price);
                $subtotalCents = $unitPriceCents * $quantity;

                if (
                    $unitPriceCents < 0 ||
                    $unitCostCents < 0 ||
                    $subtotalCents > self::MAX_AMOUNT_CENTS - $totalCents
                ) {
                    throw ValidationException::withMessages([
                        'items' => 'Total transaksi melebihi batas nominal yang diperbolehkan.',
                    ]);
                }

                $totalCents += $subtotalCents;
                $lineItems[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'unit_price_cents' => $unitPriceCents,
                    'unit_cost_cents' => $unitCostCents,
                    'subtotal_cents' => $subtotalCents,
                ];
            }

            $amountReceivedCents = $this->toCents($validated['amount_received']);
            if ($validated['payment_method'] === 'CASH') {
                if ($amountReceivedCents < $totalCents) {
                    throw ValidationException::withMessages([
                        'amount_received' => 'Nominal pembayaran tunai kurang dari total transaksi.',
                    ]);
                }
            } elseif ($amountReceivedCents !== $totalCents) {
                throw ValidationException::withMessages([
                    'amount_received' => 'Pembayaran non-tunai harus sama dengan total transaksi.',
                ]);
            }

            $sale = RetailSale::create([
                'sale_code' => 'POS-'.Str::upper((string) Str::ulid()),
                'customer_name' => $validated['customer_name'] ?? null,
                'total_amount' => $totalCents / 100,
                'payment_method' => $validated['payment_method'],
                'amount_received' => $amountReceivedCents / 100,
                'change_amount' => max(0, $amountReceivedCents - $totalCents) / 100,
                'paid_at' => now(),
                'cashier_id' => $request->user()->getAuthIdentifier(),
            ]);

            foreach ($lineItems as $lineItem) {
                $product = $lineItem['product'];
                $quantity = $lineItem['quantity'];

                $sale->items()->create([
                    'product_id' => $product->id,
                    'product_sku' => $product->sku,
                    'product_name' => $product->name,
                    'quantity' => $quantity,
                    'unit_price' => $lineItem['unit_price_cents'] / 100,
                    'unit_cost' => $lineItem['unit_cost_cents'] / 100,
                    'subtotal' => $lineItem['subtotal_cents'] / 100,
                ]);

                $product->decrement('stock', $quantity);
            }

            return $sale->load(['items', 'cashier:id,name']);
        });

        return response()->json([
            'message' => 'Transaksi sparepart berhasil dicatat.',
            'sale' => $sale,
        ], 201);
    }

    private function toCents(string|int|float $amount): int
    {
        $parts = explode('.', (string) $amount, 2);
        $wholeAmount = (int) $parts[0];
        $fractionalAmount = (int) str_pad(substr($parts[1] ?? '', 0, 2), 2, '0');

        return ($wholeAmount * 100) + $fractionalAmount;
    }
}
