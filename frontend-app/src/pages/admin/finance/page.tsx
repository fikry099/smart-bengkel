import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Loader2,
  Plus,
  ReceiptText,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import API from '../../../services/api';
import { showToast } from '../../../utils/swalHelper';
import {
  downloadFinanceReportExcel,
  type FinanceExportData,
} from '../../../utils/financeReportExcel';

type FinanceSummary = {
  total_income: number;
  total_hpp: number;
  total_expenses: number;
  gross_profit: number;
  net_profit: number;
};

type FinancePayment = {
  id: number;
  transaction_code: string;
  transaction_type: 'SERVICE' | 'SPAREPART';
  detail: string | null;
  total_amount: string | number;
  payment_method: 'CASH' | 'TRANSFER' | 'QRIS';
  amount_received: string | number | null;
  change_amount: string | number | null;
  paid_at: string;
};

type FinanceExpense = {
  id: number;
  title: string;
  category: string | null;
  amount: string | number;
  expense_date: string;
  notes: string | null;
};

type FinanceReport = {
  summary: FinanceSummary;
  payments: FinancePayment[];
  expenses: FinanceExpense[];
};

type FinancePagination = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
};

interface FinancePaginationProps {
  pagination: FinancePagination;
  loading: boolean;
  itemLabel: string;
  onPageChange: (page: number) => void;
  onPerPageChange: (perPage: number) => void;
}

const FinancePaginationControls: React.FC<FinancePaginationProps> = ({
  pagination,
  loading,
  itemLabel,
  onPageChange,
  onPerPageChange,
}) => {
  if (loading || pagination.total === 0) return null;

  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 bg-[#F4F5F3]/50 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span>
          Menampilkan <strong className="text-slate-900">{pagination.from || 0}</strong> -{' '}
          <strong className="text-slate-900">{pagination.to || 0}</strong> dari{' '}
          <strong className="text-slate-900">{pagination.total}</strong> {itemLabel}
        </span>
        <label className="flex items-center gap-1.5 border-l border-slate-300 pl-3">
          <span className="text-slate-500">Tampilkan:</span>
          <select
            value={pagination.per_page}
            onChange={(event) => onPerPageChange(Number(event.target.value))}
            className="cursor-pointer rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:border-red-600 focus:outline-hidden"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={pagination.current_page === 1}
          aria-label="Halaman pertama"
          className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronsLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(pagination.current_page - 1)}
          disabled={pagination.current_page === 1}
          aria-label="Halaman sebelumnya"
          className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-3 py-1 font-bold text-slate-800">
          {pagination.current_page} / {pagination.last_page}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(pagination.current_page + 1)}
          disabled={pagination.current_page >= pagination.last_page}
          aria-label="Halaman selanjutnya"
          className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(pagination.last_page)}
          disabled={pagination.current_page >= pagination.last_page}
          aria-label="Halaman terakhir"
          className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronsRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

const emptySummary: FinanceSummary = {
  total_income: 0,
  total_hpp: 0,
  total_expenses: 0,
  gross_profit: 0,
  net_profit: 0,
};

const localDate = () => {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

const formatCurrency = (amount: number | string | null | undefined) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const formatDate = (date: string | null | undefined) =>
  date ? new Date(date).toLocaleDateString('id-ID', { dateStyle: 'medium' }) : '-';

const paymentMethodLabel = (method: FinancePayment['payment_method']) => {
  if (method === 'CASH') return 'Tunai';
  if (method === 'TRANSFER') return 'Transfer';
  return 'QRIS';
};

export const FinancePage: React.FC = () => {
  const [report, setReport] = useState<FinanceReport>({
    summary: emptySummary,
    payments: [],
    expenses: [],
  });
  const [loading, setLoading] = useState(true);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [expensesPage, setExpensesPage] = useState(1);
  const [expensesPerPage, setExpensesPerPage] = useState(10);
  const [paymentsPage, setPaymentsPage] = useState(1);
  const [paymentsPerPage, setPaymentsPerPage] = useState(10);
  const [reportRefreshKey, setReportRefreshKey] = useState(0);
  const [expensesPagination, setExpensesPagination] = useState<FinancePagination>({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
    from: null,
    to: null,
  });
  const [paymentsPagination, setPaymentsPagination] = useState<FinancePagination>({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
    from: null,
    to: null,
  });
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(localDate);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isExpenseModalOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) setIsExpenseModalOpen(false);
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isExpenseModalOpen, submitting]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const fetchReport = async () => {
      setExpensesLoading(true);
      setPaymentsLoading(true);
      try {
        const response = await API.get('/finance/report', {
          params: {
            expenses_page: expensesPage,
            expenses_per_page: expensesPerPage,
            payments_page: paymentsPage,
            payments_per_page: paymentsPerPage,
          },
          signal: controller.signal,
        });
        if (active) {
          setReport({
            summary: { ...emptySummary, ...response.data?.summary },
            payments: response.data?.payments || [],
            expenses: response.data?.expenses || [],
          });
          if (response.data?.payments_pagination) {
            setPaymentsPagination(response.data.payments_pagination);
          }
          if (response.data?.expenses_pagination) {
            setExpensesPagination(response.data.expenses_pagination);
          }
        }
      } catch (error: any) {
        if (active && !controller.signal.aborted) {
          showToast(
            'error',
            'Gagal Memuat Laporan',
            error.response?.data?.message || 'Data laporan keuangan tidak dapat dimuat.'
          );
        }
      } finally {
        if (active && !controller.signal.aborted) {
          setLoading(false);
          setExpensesLoading(false);
          setPaymentsLoading(false);
        }
      }
    };

    void fetchReport();
    return () => {
      active = false;
      controller.abort();
    };
  }, [expensesPage, expensesPerPage, paymentsPage, paymentsPerPage, reportRefreshKey]);

  const handleSubmitExpense = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      await API.post('/finance/expenses', {
        title: title.trim(),
        category: category.trim() || null,
        amount,
        expense_date: expenseDate,
        notes: notes.trim() || null,
      });
      setExpensesPage(1);
      setReportRefreshKey((key) => key + 1);
      setTitle('');
      setCategory('');
      setAmount('');
      setExpenseDate(localDate());
      setNotes('');
      setIsExpenseModalOpen(false);
      showToast('success', 'Pengeluaran Tercatat', 'Pengeluaran berhasil disimpan.');
    } catch (error: any) {
      const validationErrors = Object.values(error.response?.data?.errors || {}).flat();
      showToast(
        'error',
        'Gagal Mencatat Pengeluaran',
        validationErrors.join(' ') || error.response?.data?.message || 'Pengeluaran tidak dapat disimpan.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportReport = async () => {
    if (exporting) return;

    setExporting(true);
    try {
      const response = await API.get<FinanceExportData>('/finance/export');
      await downloadFinanceReportExcel(response.data);
      showToast('success', 'Export Berhasil', 'Laporan keuangan Excel berhasil dibuat.');
    } catch (error: any) {
      showToast(
        'error',
        'Export Gagal',
        error.response?.data?.message
          || (error instanceof Error ? error.message : 'Laporan keuangan belum dapat diexport.')
      );
    } finally {
      setExporting(false);
    }
  };

  const summaryCards = [
    {
      label: 'Omzet Servis & Sparepart',
      amount: report.summary.total_income,
      icon: Wallet,
      iconBgClass: 'bg-emerald-50',
      iconClass: 'text-emerald-600',
      amountClass: 'text-slate-900',
    },
    {
      label: 'HPP Sparepart',
      amount: report.summary.total_hpp,
      icon: TrendingDown,
      iconBgClass: 'bg-slate-100',
      amountClass: 'text-slate-900',
      iconClass: 'text-slate-500',
    },
    {
      label: 'Laba Kotor',
      amount: report.summary.gross_profit,
      icon: TrendingUp,
      iconBgClass: 'bg-blue-50',
      iconClass: 'text-blue-600',
      amountClass: 'text-slate-900',
    },
    {
      label: 'Total Pengeluaran',
      amount: report.summary.total_expenses,
      icon: ReceiptText,
      iconBgClass: 'bg-red-50',
      amountClass: 'text-red-700',
      iconClass: 'text-red-600',
    },
    {
      label: 'Estimasi Laba Bersih',
      amount: report.summary.net_profit,
      icon: TrendingUp,
      iconBgClass: 'bg-amber-50',
      iconClass: 'text-amber-700',
      amountClass: 'text-slate-900',
    },
  ];

  return (
    <div className="w-full space-y-6 pb-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Laporan Keuangan</h1>
          <p className="text-xs text-slate-500">
            Ringkasan omzet servis dan penjualan sparepart, HPP, pengeluaran operasional, serta estimasi laba bengkel.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0">
          <button
            type="button"
            onClick={() => void handleExportReport()}
            disabled={exporting || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-extrabold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {exporting ? 'Membuat Excel...' : 'Export Excel'}
          </button>
          <button
            type="button"
            onClick={() => setIsExpenseModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-red-700 sm:shrink-0"
          >
            <Plus className="h-4 w-4" />
            Catat Pengeluaran
          </button>
        </div>
      </header>

      <section className="space-y-3">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {summaryCards.map(({ label, amount: value, icon: Icon, iconBgClass, iconClass, amountClass }) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-bold text-slate-500">{label}</p>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${iconBgClass}`}>
                  <Icon className={`h-4 w-4 ${iconClass}`} />
                </span>
              </div>
              <h3 className={`mt-2 text-xl font-black tracking-tight sm:text-2xl ${amountClass}`}>
                {loading ? (
                  <span className="text-xs font-semibold text-slate-400">Memuat...</span>
                ) : (
                  formatCurrency(value)
                )}
              </h3>
            </div>
          ))}
        </div>
      </section>

      <div className="space-y-5">
        {isExpenseModalOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !submitting) setIsExpenseModalOpen(false);
            }}
          >
            <form
              onSubmit={handleSubmitExpense}
              role="dialog"
              aria-modal="true"
              aria-labelledby="expense-modal-title"
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
                <div>
                  <h2 id="expense-modal-title" className="text-base font-black text-slate-900">Catat Pengeluaran</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Catat biaya operasional agar ikut masuk ke perhitungan laba bersih.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  disabled={submitting}
                  aria-label="Tutup form pengeluaran"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-4 p-5">
                <div className="space-y-1.5">
                  <label htmlFor="expense-title" className="text-xs font-bold text-slate-700">Nama pengeluaran</label>
                  <input
                    id="expense-title"
                    required
                    maxLength={255}
                    autoFocus
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Contoh: Listrik bengkel"
                    className="w-full rounded-xl border border-slate-300 bg-[#F4F5F3] px-3 py-2.5 text-xs outline-none transition focus:border-red-600 focus:bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="expense-category" className="text-xs font-bold text-slate-700">Kategori (opsional)</label>
                    <input
                      id="expense-category"
                      maxLength={100}
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                      placeholder="Operasional"
                      className="w-full rounded-xl border border-slate-300 bg-[#F4F5F3] px-3 py-2.5 text-xs outline-none transition focus:border-red-600 focus:bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="expense-date" className="text-xs font-bold text-slate-700">Tanggal</label>
                    <div className="relative">
                      <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="expense-date"
                        type="date"
                        required
                        value={expenseDate}
                        onChange={(event) => setExpenseDate(event.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F4F5F3] py-2.5 pl-9 pr-2 text-xs outline-none transition focus:border-red-600 focus:bg-white"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="expense-amount" className="text-xs font-bold text-slate-700">Nominal pengeluaran</label>
                  <div className="flex items-center rounded-xl border border-slate-300 bg-[#F4F5F3] focus-within:border-red-600 focus-within:bg-white">
                    <span className="pl-3 text-xs font-bold text-slate-400">Rp</span>
                    <input
                      id="expense-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      placeholder="0"
                      className="w-full min-w-0 bg-transparent py-2.5 pl-2 pr-3 text-xs outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="expense-notes" className="text-xs font-bold text-slate-700">Catatan (opsional)</label>
                  <textarea
                    id="expense-notes"
                    maxLength={2000}
                    rows={3}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Keterangan tambahan"
                    className="w-full resize-y rounded-xl border border-slate-300 bg-[#F4F5F3] px-3 py-2.5 text-xs outline-none transition focus:border-red-600 focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  {submitting ? 'Menyimpan...' : 'Simpan Pengeluaran'}
                </button>
              </div>
            </form>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-black text-slate-900">Riwayat Pengeluaran</h2>
              <p className="mt-1 text-[11px] text-slate-500">
                {expensesLoading
                  ? 'Memuat catatan pengeluaran...'
                  : `${expensesPagination.total} catatan. Ringkasan mencakup seluruh pengeluaran.`}
              </p>
            </div>
            {!expensesLoading && expensesPagination.total > 0 && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-600">
                {expensesPagination.total} catatan
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Tanggal</th>
                  <th className="px-5 py-3.5 font-bold">Pengeluaran</th>
                  <th className="px-5 py-3.5 font-bold">Kategori</th>
                  <th className="px-5 py-3.5 text-right font-bold">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expensesLoading && (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-slate-400">
                      Memuat riwayat pengeluaran...
                    </td>
                  </tr>
                )}
                {!expensesLoading && report.expenses.map((expense) => (
                  <tr key={expense.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-4 text-slate-500">{formatDate(expense.expense_date)}</td>
                    <td className="max-w-lg px-5 py-4">
                      <p className="font-bold text-slate-800">{expense.title}</p>
                      {expense.notes && <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{expense.notes}</p>}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                        {expense.category || 'Umum'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right font-bold tabular-nums text-slate-900">
                      {formatCurrency(expense.amount)}
                    </td>
                  </tr>
                ))}
                {!expensesLoading && report.expenses.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center">
                      <div className="flex flex-col items-center">
                        <span className="grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-400">
                          <ReceiptText className="h-5 w-5" />
                        </span>
                        <p className="mt-3 text-xs font-bold text-slate-700">Belum ada pengeluaran yang dicatat</p>
                        <p className="mt-1 text-[11px] text-slate-500">Catatan pengeluaran akan muncul di sini.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <FinancePaginationControls
            pagination={expensesPagination}
            loading={expensesLoading}
            itemLabel="pengeluaran"
            onPageChange={setExpensesPage}
            onPerPageChange={(perPage) => {
              setExpensesPerPage(perPage);
              setExpensesPage(1);
            }}
          />
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-black text-slate-900">Transaksi Lunas</h2>
            <p className="mt-1 text-[11px] text-slate-500">
              {paymentsLoading
                ? 'Memuat transaksi pembayaran...'
                : `Pembayaran servis dan penjualan sparepart yang lunas. ${paymentsPagination.total} transaksi tercatat.`}
            </p>
          </div>
          {!paymentsLoading && paymentsPagination.total > 0 && (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-600">
              {paymentsPagination.total} transaksi
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-bold">Waktu Lunas</th>
                <th className="px-5 py-3.5 font-bold">Transaksi / Pembeli atau Kendaraan</th>
                <th className="px-5 py-3.5 font-bold">Metode</th>
                <th className="px-5 py-3.5 text-right font-bold">Total Dibayar</th>
                <th className="px-5 py-3.5 text-right font-bold">Diterima / Kembalian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paymentsLoading && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                    Memuat riwayat pembayaran...
                  </td>
                </tr>
              )}
              {!paymentsLoading && report.payments.map((payment) => (
                <tr key={`${payment.transaction_type}-${payment.id}`} className="transition-colors hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                    {new Date(payment.paid_at).toLocaleString('id-ID')}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-bold text-slate-800">{payment.transaction_code}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {payment.transaction_type === 'SPAREPART' ? 'Penjualan sparepart' : 'Servis kendaraan'}
                      {payment.detail ? ` · ${payment.detail}` : ''}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700">
                      {paymentMethodLabel(payment.payment_method)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right font-bold tabular-nums text-slate-900">
                    {formatCurrency(payment.total_amount)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right tabular-nums text-slate-600">
                    {formatCurrency(payment.amount_received)} / {formatCurrency(payment.change_amount)}
                  </td>
                </tr>
              ))}
              {!paymentsLoading && report.payments.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <span className="grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-400">
                        <ReceiptText className="h-5 w-5" />
                      </span>
                      <p className="mt-3 text-xs font-bold text-slate-700">Belum ada transaksi lunas</p>
                      <p className="mt-1 text-[11px] text-slate-500">Transaksi yang lunas akan tercatat di sini.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <FinancePaginationControls
          pagination={paymentsPagination}
          loading={paymentsLoading}
          itemLabel="transaksi"
          onPageChange={setPaymentsPage}
          onPerPageChange={(perPage) => {
            setPaymentsPerPage(perPage);
            setPaymentsPage(1);
          }}
        />
      </section>
    </div>
  );
};
