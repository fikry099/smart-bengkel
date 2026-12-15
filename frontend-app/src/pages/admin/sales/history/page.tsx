import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, ReceiptText } from 'lucide-react';
import { Link } from 'react-router-dom';
import API from '../../../../services/api';
import { showToast } from '../../../../utils/swalHelper';
import {
  emptyPageInfo,
  formatCurrency,
  formatDateTime,
  getApiErrorMessage,
  paymentMethodLabel,
  type PageInfo,
  type RetailSale,
} from '../types';

export const SalesHistoryPage: React.FC = () => {
  const [sales, setSales] = useState<RetailSale[]>([]);
  const [pagination, setPagination] = useState<PageInfo>({ ...emptyPageInfo, per_page: 10 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadSales = async () => {
      setLoading(true);
      try {
        const response = await API.get<{
          sales: RetailSale[];
          pagination: PageInfo;
        }>('/retail-sales', {
          params: { page, per_page: pagination.per_page },
          signal: controller.signal,
        });

        if (!Array.isArray(response.data.sales) || !response.data.pagination) {
          throw new Error('Format riwayat transaksi dari server tidak sesuai.');
        }

        if (active) {
          setSales(response.data.sales);
          setPagination(response.data.pagination);
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          showToast('error', 'Gagal Memuat Riwayat', getApiErrorMessage(error, 'Riwayat transaksi tidak dapat dimuat.'));
        }
      } finally {
        if (active && !controller.signal.aborted) setLoading(false);
      }
    };

    void loadSales();
    return () => {
      active = false;
      controller.abort();
    };
  }, [page, pagination.per_page]);

  return (
    <div className="w-full space-y-6 pb-12">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Riwayat Penjualan Sparepart</h1>
          <p className="mt-1 text-xs text-slate-500">
            Tinjau transaksi sparepart yang sudah dicatat.
          </p>
        </div>
        <Link
          to="/auth-admin/sales"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Penjualan
        </Link>
      </header>

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-black text-slate-900">Semua Transaksi</h2>
            <p className="mt-1 text-[11px] text-slate-500">
              {loading ? 'Memuat riwayat...' : `${pagination.total} transaksi tercatat`}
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
              {loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">Memuat riwayat transaksi...</td>
                </tr>
              )}
              {!loading && sales.map((sale) => (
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
              {!loading && sales.length === 0 && (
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
        {pagination.last_page > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
            <span className="text-slate-500">
              Halaman {pagination.current_page} dari {pagination.last_page}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
                disabled={pagination.current_page <= 1 || loading}
                aria-label="Riwayat sebelumnya"
                className="rounded-lg border border-slate-200 p-2 text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPage((currentPage) => Math.min(pagination.last_page, currentPage + 1))}
                disabled={pagination.current_page >= pagination.last_page || loading}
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
