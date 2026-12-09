import React, { useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Loader2,
  Minus,
  Package,
  Plus,
  ReceiptText,
  Search,
  ShoppingCart,
  Trash2,
  UserRound,
} from 'lucide-react';
import API from '../../../services/api';
import { showToast } from '../../../utils/swalHelper';

type PaymentMethod = 'CASH' | 'TRANSFER' | 'QRIS';

interface PageInfo {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

interface SalesProduct {
  id: number;
  sku: string;
  name: string;
  brand: string | null;
  selling_price: number | string;
  stock: number;
  is_active: boolean;
}

interface CartItem {
  product: SalesProduct;
  quantity: number;
}

interface RetailSaleItem {
  id: number;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number | string;
  subtotal: number | string;
}

interface RetailSale {
  id: number;
  sale_code: string;
  customer_name: string | null;
  total_amount: number | string;
  payment_method: PaymentMethod;
  amount_received: number | string;
  change_amount: number | string;
  paid_at: string;
  cashier: { id: number; name: string } | null;
  items: RetailSaleItem[];
}

interface RetailSaleResponse {
  sale: RetailSale;
}

const emptyPageInfo: PageInfo = {
  current_page: 1,
  last_page: 1,
  per_page: 12,
  total: 0,
  from: null,
  to: null,
};

const toAmount = (amount: number | string): number => {
  const parsedAmount = Number(amount);
  return Number.isFinite(parsedAmount) ? parsedAmount : 0;
};

const formatCurrency = (amount: number | string): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(toAmount(amount));

const formatDateTime = (date: string): string =>
  new Date(date).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(error)) {
    const validationMessage = Object.values(error.response?.data?.errors ?? {}).flat().join(' ');
    return validationMessage || error.response?.data?.message || fallback;
  }

  return error instanceof Error ? error.message : fallback;
};

const paymentMethodLabel = (method: PaymentMethod): string => {
  if (method === 'CASH') return 'Tunai';
  if (method === 'TRANSFER') return 'Transfer';
  return 'QRIS';
};

export const SalesPage: React.FC = () => {
  const [products, setProducts] = useState<SalesProduct[]>([]);
  const [productsPagination, setProductsPagination] = useState<PageInfo>(emptyPageInfo);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productSearch, setProductSearch] = useState('');
  const [productPage, setProductPage] = useState(1);
  const [inventoryRefreshKey, setInventoryRefreshKey] = useState(0);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [cashReceived, setCashReceived] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastSale, setLastSale] = useState<RetailSale | null>(null);

  const [sales, setSales] = useState<RetailSale[]>([]);
  const [salesPagination, setSalesPagination] = useState<PageInfo>({
    ...emptyPageInfo,
    per_page: 5,
  });
  const [salesLoading, setSalesLoading] = useState(true);
  const [salesPage, setSalesPage] = useState(1);
  const [salesRefreshKey, setSalesRefreshKey] = useState(0);

  const cartTotal = useMemo(
    () => cart.reduce(
      (total, item) => total + toAmount(item.product.selling_price) * item.quantity,
      0
    ),
    [cart]
  );
  const receivedAmount = paymentMethod === 'CASH' ? Number(cashReceived) || 0 : cartTotal;
  const changeAmount = Math.max(0, receivedAmount - cartTotal);
  const isCheckoutReady =
    cart.length > 0 &&
    receivedAmount >= cartTotal &&
    (paymentMethod === 'CASH' || receivedAmount === cartTotal);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadProducts = async () => {
      setProductsLoading(true);
      try {
        const response = await API.get<{
          products: SalesProduct[];
          pagination: PageInfo;
        }>('/products', {
          params: {
            type: 'sparepart',
            search: productSearch.trim() || undefined,
            page: productPage,
            per_page: emptyPageInfo.per_page,
          },
          signal: controller.signal,
        });

        if (!Array.isArray(response.data.products) || !response.data.pagination) {
          throw new Error('Format data katalog sparepart dari server tidak sesuai.');
        }

        if (active) {
          setProducts(response.data.products);
          setProductsPagination(response.data.pagination);
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          showToast('error', 'Gagal Memuat Sparepart', getApiErrorMessage(error, 'Katalog sparepart tidak dapat dimuat.'));
        }
      } finally {
        if (active && !controller.signal.aborted) setProductsLoading(false);
      }
    };

    const debounce = window.setTimeout(() => {
      void loadProducts();
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(debounce);
      controller.abort();
    };
  }, [productPage, productSearch, inventoryRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadSales = async () => {
      setSalesLoading(true);
      try {
        const response = await API.get<{
          sales: RetailSale[];
          pagination: PageInfo;
        }>('/retail-sales', {
          params: { page: salesPage, per_page: salesPagination.per_page },
          signal: controller.signal,
        });

        if (!Array.isArray(response.data.sales) || !response.data.pagination) {
          throw new Error('Format riwayat transaksi dari server tidak sesuai.');
        }

        if (active) {
          setSales(response.data.sales);
          setSalesPagination(response.data.pagination);
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          showToast('error', 'Gagal Memuat Riwayat', getApiErrorMessage(error, 'Riwayat transaksi tidak dapat dimuat.'));
        }
      } finally {
        if (active && !controller.signal.aborted) setSalesLoading(false);
      }
    };

    void loadSales();
    return () => {
      active = false;
      controller.abort();
    };
  }, [salesPage, salesPagination.per_page, salesRefreshKey]);

  const addToCart = (product: SalesProduct) => {
    if (!product.is_active || product.stock < 1) return;

    setCart((currentCart) => {
      const existingItem = currentCart.find((item) => item.product.id === product.id);
      if (!existingItem) return [...currentCart, { product, quantity: 1 }];
      if (existingItem.quantity >= product.stock) return currentCart;

      return currentCart.map((item) => (
        item.product.id === product.id
          ? { ...item, product, quantity: item.quantity + 1 }
          : item
      ));
    });
    setLastSale(null);
  };

  const updateQuantity = (productId: number, quantity: number) => {
    setCart((currentCart) => currentCart.flatMap((item) => {
      if (item.product.id !== productId) return [item];
      if (quantity < 1) return [];
      return [{ ...item, quantity: Math.min(quantity, item.product.stock) }];
    }));
  };

  const handlePaymentMethodChange = (method: string) => {
    if (method === 'CASH') {
      setPaymentMethod(method);
      setCashReceived(String(cartTotal));
      return;
    }

    if (method === 'TRANSFER' || method === 'QRIS') setPaymentMethod(method);
  };

  const handleSubmitSale = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!isCheckoutReady) {
      showToast('warning', 'Pembayaran Belum Cukup', 'Pastikan item dan nominal pembayaran sudah benar.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await API.post<RetailSaleResponse>('/retail-sales', {
        customer_name: customerName.trim() || null,
        payment_method: paymentMethod,
        amount_received: receivedAmount,
        items: cart.map(({ product, quantity }) => ({
          product_id: product.id,
          quantity,
        })),
      });

      if (!response.data.sale?.sale_code) {
        throw new Error('Transaksi berhasil dikirim, tetapi data nota tidak diterima.');
      }

      setLastSale(response.data.sale);
      setCart([]);
      setCustomerName('');
      setCashReceived('');
      setPaymentMethod('CASH');
      setSalesPage(1);
      setInventoryRefreshKey((key) => key + 1);
      setSalesRefreshKey((key) => key + 1);
      showToast('success', 'Transaksi Berhasil', `Transaksi ${response.data.sale.sale_code} berhasil dicatat.`);
    } catch (error) {
      showToast('error', 'Transaksi Gagal', getApiErrorMessage(error, 'Transaksi tidak dapat disimpan.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6 pb-12">
      <header>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">Penjualan Sparepart</h1>
        <p className="mt-1 text-xs text-slate-500">
          Catat pembelian sparepart tanpa membuat service order atau data kendaraan.
        </p>
      </header>

      {lastSale && (
        <section role="status" className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-extrabold text-emerald-900">Transaksi berhasil dicatat</p>
              <p className="mt-1 text-xs text-emerald-800">
                {lastSale.sale_code} · {formatCurrency(lastSale.total_amount)} · {formatDateTime(lastSale.paid_at)}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-800">
            Kembalian: {formatCurrency(lastSale.change_amount)}
          </span>
        </section>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.85fr)]">
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900">Pilih Sparepart</h2>
              <p className="mt-1 text-[11px] text-slate-500">
                {productsPagination.total} item dalam katalog
              </p>
            </div>
            <label className="relative block w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={productSearch}
                onChange={(event) => {
                  setProductSearch(event.target.value);
                  setProductPage(1);
                }}
                placeholder="Cari nama, SKU, atau merek"
                aria-label="Cari sparepart"
                className="w-full rounded-xl border border-slate-200 bg-[#F4F5F3] py-2.5 pl-9 pr-3 text-xs outline-none transition focus:border-red-500 focus:bg-white"
              />
            </label>
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-2 2xl:grid-cols-3">
            {productsLoading && (
              <div className="col-span-full flex min-h-40 items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Memuat katalog sparepart...
              </div>
            )}
            {!productsLoading && products.map((product) => {
              const isUnavailable = !product.is_active || product.stock < 1;
              return (
                <article key={product.id} className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-red-200">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-red-50 text-red-600">
                        <Package className="h-4 w-4" />
                      </span>
                      <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${
                        product.stock > 0 ? 'bg-slate-100 text-slate-600' : 'bg-red-50 text-red-700'
                      }`}>
                        Stok {product.stock}
                      </span>
                    </div>
                    <h3 className="mt-3 line-clamp-2 text-sm font-extrabold text-slate-900">{product.name}</h3>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {product.sku}{product.brand ? ` · ${product.brand}` : ''}
                    </p>
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-2">
                    <p className="text-sm font-black tabular-nums text-slate-900">
                      {formatCurrency(product.selling_price)}
                    </p>
                    <button
                      type="button"
                      onClick={() => addToCart(product)}
                      disabled={isUnavailable}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-[11px] font-extrabold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {product.is_active ? 'Tambah' : 'Nonaktif'}
                    </button>
                  </div>
                </article>
              );
            })}
            {!productsLoading && products.length === 0 && (
              <div className="col-span-full flex min-h-40 flex-col items-center justify-center text-center">
                <Package className="h-8 w-8 text-slate-300" />
                <p className="mt-2 text-xs font-bold text-slate-700">Sparepart tidak ditemukan</p>
                <p className="mt-1 text-[11px] text-slate-500">Coba kata kunci lain atau periksa katalog inventori.</p>
              </div>
            )}
          </div>

          {productsPagination.total > productsPagination.per_page && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs">
              <span className="text-slate-500">
                Halaman {productsPagination.current_page} dari {productsPagination.last_page}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setProductPage((page) => Math.max(1, page - 1))}
                  disabled={productsPagination.current_page <= 1 || productsLoading}
                  aria-label="Halaman sparepart sebelumnya"
                  className="rounded-lg border border-slate-200 p-2 text-slate-700 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setProductPage((page) => Math.min(productsPagination.last_page, page + 1))}
                  disabled={productsPagination.current_page >= productsPagination.last_page || productsLoading}
                  aria-label="Halaman sparepart selanjutnya"
                  className="rounded-lg border border-slate-200 p-2 text-slate-700 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>

        <form onSubmit={handleSubmitSale} className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-black text-slate-900">Keranjang Transaksi</h2>
              <p className="mt-1 text-[11px] text-slate-500">{cart.length} jenis sparepart</p>
            </div>
            <ShoppingCart className="h-5 w-5 text-red-600" />
          </div>

          <div className="max-h-[380px] space-y-3 overflow-y-auto p-4">
            {cart.length === 0 ? (
              <div className="flex min-h-32 flex-col items-center justify-center text-center">
                <ShoppingCart className="h-8 w-8 text-slate-300" />
                <p className="mt-2 text-xs font-bold text-slate-700">Keranjang masih kosong</p>
                <p className="mt-1 text-[11px] text-slate-500">Pilih sparepart untuk memulai transaksi.</p>
              </div>
            ) : cart.map(({ product, quantity }) => (
              <article key={product.id} className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-xs font-bold text-slate-900">{product.name}</h3>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {formatCurrency(product.selling_price)} / item
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, 0)}
                    aria-label={`Hapus ${product.name} dari keranjang`}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, quantity - 1)}
                      aria-label={`Kurangi jumlah ${product.name}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={product.stock}
                      value={quantity}
                      onChange={(event) => updateQuantity(product.id, Number(event.target.value))}
                      aria-label={`Jumlah ${product.name}`}
                      className="w-14 rounded-lg border border-slate-200 px-2 py-1.5 text-center text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, quantity + 1)}
                      disabled={quantity >= product.stock}
                      aria-label={`Tambah jumlah ${product.name}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs font-extrabold tabular-nums text-slate-900">
                    {formatCurrency(toAmount(product.selling_price) * quantity)}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="space-y-4 border-t border-slate-100 bg-slate-50/60 p-4">
            <label className="block space-y-1.5">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <UserRound className="h-3.5 w-3.5" /> Nama pembeli (opsional)
              </span>
              <input
                value={customerName}
                maxLength={255}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Pembeli umum"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-red-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <CreditCard className="h-3.5 w-3.5" /> Metode pembayaran
              </span>
              <select
                value={paymentMethod}
                onChange={(event) => handlePaymentMethodChange(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold outline-none focus:border-red-500"
              >
                <option value="CASH">Tunai</option>
                <option value="TRANSFER">Transfer</option>
                <option value="QRIS">QRIS</option>
              </select>
            </label>

            {paymentMethod === 'CASH' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700">Uang diterima</span>
                <div className={`flex items-center rounded-xl border border-slate-200 transition focus-within:border-red-500 ${
                  cart.length === 0 ? 'bg-slate-100' : 'bg-white'
                }`}>
                  <span className="shrink-0 pl-3 text-sm font-bold text-slate-400">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cashReceived === '' ? '' : Number(cashReceived).toLocaleString('id-ID')}
                    onChange={(event) => setCashReceived(event.target.value.replace(/\D/g, ''))}
                    disabled={cart.length === 0}
                    placeholder="Masukkan nominal pembayaran"
                    className="w-full min-w-0 bg-transparent px-3 py-3 text-base font-semibold outline-none"
                  />
                </div>
              </label>
            )}

            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div className="flex justify-between text-xs text-slate-600">
                <span>Total belanja</span>
                <span className="font-extrabold text-slate-900">{formatCurrency(cartTotal)}</span>
              </div>
              {paymentMethod === 'CASH' && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-3 py-2.5">
                  <span className="text-sm font-bold text-emerald-800">Kembalian</span>
                  <span className="text-lg font-black text-emerald-800">{formatCurrency(changeAmount)}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!isCheckoutReady || submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ReceiptText className="h-4 w-4" />}
              {submitting ? 'Menyimpan transaksi...' : 'Selesaikan Transaksi'}
            </button>
            <p className="text-center text-[10px] leading-relaxed text-slate-500">
              Stok berkurang setelah pembayaran berhasil dicatat.
            </p>
          </div>
        </form>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-black text-slate-900">Transaksi Sparepart Terbaru</h2>
            <p className="mt-1 text-[11px] text-slate-500">
              {salesLoading ? 'Memuat riwayat...' : `${salesPagination.total} transaksi tercatat`}
            </p>
          </div>
          <ReceiptText className="h-5 w-5 text-slate-400" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-bold">Waktu</th>
                <th className="px-5 py-3 font-bold">Kode / Pembeli</th>
                <th className="px-5 py-3 font-bold">Item</th>
                <th className="px-5 py-3 font-bold">Pembayaran</th>
                <th className="px-5 py-3 text-right font-bold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {salesLoading && (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">Memuat riwayat transaksi...</td></tr>
              )}
              {!salesLoading && sales.map((sale) => (
                <tr key={sale.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-4 text-slate-500">{formatDateTime(sale.paid_at)}</td>
                  <td className="px-5 py-4">
                    <p className="font-bold text-slate-800">{sale.sale_code}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{sale.customer_name || 'Pembeli umum'}</p>
                  </td>
                  <td className="max-w-sm px-5 py-4 text-slate-600">
                    {sale.items.map((item) => `${item.product_name} × ${item.quantity}`).join(', ')}
                  </td>
                  <td className="px-5 py-4 text-slate-600">{paymentMethodLabel(sale.payment_method)}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-right font-extrabold tabular-nums text-slate-900">
                    {formatCurrency(sale.total_amount)}
                  </td>
                </tr>
              ))}
              {!salesLoading && sales.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center">
                    <p className="text-xs font-bold text-slate-700">Belum ada transaksi sparepart</p>
                    <p className="mt-1 text-[11px] text-slate-500">Transaksi yang berhasil akan muncul di sini.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {salesPagination.last_page > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
            <span className="text-slate-500">
              Halaman {salesPagination.current_page} dari {salesPagination.last_page}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSalesPage((page) => Math.max(1, page - 1))}
                disabled={salesPagination.current_page <= 1 || salesLoading}
                aria-label="Riwayat sebelumnya"
                className="rounded-lg border border-slate-200 p-2 text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSalesPage((page) => Math.min(salesPagination.last_page, page + 1))}
                disabled={salesPagination.current_page >= salesPagination.last_page || salesLoading}
                aria-label="Riwayat selanjutnya"
                className="rounded-lg border border-slate-200 p-2 text-slate-700 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
