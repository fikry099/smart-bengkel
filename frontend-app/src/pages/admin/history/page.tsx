import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MessageCircle,
  Search,
} from 'lucide-react';
import API from '../../../services/api';
import { showToast } from '../../../utils/swalHelper';
import { WorkshopTable } from '../../../components/workshop/WorkshopTable';

interface HistoryPagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const searchFromUrl = searchParams.get('search') || '';
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchFromUrl);
  const [debouncedSearch, setDebouncedSearch] = useState(searchFromUrl);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [reminderMode, setReminderMode] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [pagination, setPagination] = useState<HistoryPagination>({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
    from: null,
    to: null,
  });

  useEffect(() => {
    setSearch(searchFromUrl);
    setPage(1);
  }, [searchFromUrl]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();

    const fetchHistoryOrders = async () => {
      setLoading(true);
      try {
        const response = await API.get('/workshop/orders/history', {
          params: {
            page,
            per_page: perPage,
            search: debouncedSearch.trim() || undefined,
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
            reminder_due: reminderMode ? 1 : undefined,
          },
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;
        setOrders(Array.isArray(response.data?.orders) ? response.data.orders : []);
        if (response.data?.pagination) {
          setPagination(response.data.pagination);
        }
      } catch {
        if (!controller.signal.aborted) {
          showToast('error', 'Gagal', 'Gagal mengambil riwayat workshop dari server.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchHistoryOrders();

    return () => controller.abort();
  }, [page, perPage, debouncedSearch, dateFrom, dateTo, reminderMode]);

  const openOrder = (order: any) => {
    if (order.status === 'COMPLETED') {
      navigate(`/auth-admin/workshop/${order.id}/payment?stage=history&viewStage=ready`);
      return;
    }

    navigate(`/auth-admin/workshop/${order.id}?stage=history`);
  };

  const toggleReminderMode = () => {
    const nextReminderMode = !reminderMode;
    setReminderMode(nextReminderMode);
    if (nextReminderMode) {
      setDateFrom('');
      setDateTo('');
    }
    setPage(1);
  };

  const openReminderDraft = (order: any) => {
    const rawPhone = order.customer?.whatsapp_number || order.whatsapp_number || '';
    let phone = rawPhone.replace(/\D/g, '');

    if (phone.startsWith('0')) {
      phone = `62${phone.slice(1)}`;
    } else if (phone.startsWith('8')) {
      phone = `62${phone}`;
    }

    if (!phone) {
      showToast('error', 'Nomor tidak tersedia', 'Nomor WhatsApp pelanggan belum tersedia.');
      return;
    }

    const message = [
      'Selamat pagi Bapak..semoga sehat selalu..🙏🏼',
      '',
      'kami dari bengkel Bekti Auto Solution (BAS) mau menginformasikan kalau mobilnya sudah mendekati jadwal service berkala..',
      'untuk konsultasi atau booking service bisa WA di nomor ini nggih..terima kasih 🙏🏼😊',
    ].join('\n');

    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6 w-full pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Riwayat Workshop</h1>
          <p className="text-xs text-slate-600">
            Tinjau order yang sudah selesai atau dibatalkan dengan format dan rincian order yang sama.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleReminderMode}
          aria-pressed={reminderMode}
          className={`font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-xs border transition shadow-xs cursor-pointer ${
            reminderMode
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
              : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          <span>{reminderMode ? 'Semua Riwayat' : 'Reminder Service'}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-5">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="w-full">
            <h2 className="text-sm font-bold text-slate-900">Daftar Order</h2>
            <p className="text-[11px] text-slate-500">
              {reminderMode
                ? `${pagination.total} order selesai lebih dari 180 hari lalu`
                : `${pagination.total} order ditampilkan`}
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari Pelat, Kode WO, Pelanggan..."
              className="w-full bg-[#F4F5F3] border border-slate-300 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-red-600 focus:bg-white transition"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <label className="block space-y-1.5">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
              <CalendarDays className="h-3.5 w-3.5 text-red-600" />
              Dari tanggal
            </span>
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => {
                const nextDateFrom = event.target.value;
                setDateFrom(nextDateFrom);
                if (dateTo && nextDateFrom > dateTo) setDateTo('');
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
              <CalendarDays className="h-3.5 w-3.5 text-red-600" />
              Sampai tanggal
            </span>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => {
                setDateTo(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              setDateFrom('');
              setDateTo('');
              setPage(1);
            }}
            disabled={!dateFrom && !dateTo}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reset tanggal
          </button>
        </div>

        <WorkshopTable
          orders={orders}
          loading={loading}
          onSelectOrder={openOrder}
          onPrimaryAction={openOrder}
          onReminder={reminderMode ? openReminderDraft : undefined}
        />

        {!loading && pagination.total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 bg-[#F4F5F3]/50 border border-slate-200 rounded-xl gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-3">
              <span>
                Menampilkan <strong className="text-slate-900">{pagination.from || 0}</strong> -{' '}
                <strong className="text-slate-900">{pagination.to || 0}</strong> dari{' '}
                <strong className="text-slate-900">{pagination.total}</strong> riwayat
              </span>
              <div className="flex items-center gap-1.5 border-l border-slate-300 pl-3">
                <span className="text-slate-500">Tampilkan:</span>
                <select
                  value={perPage}
                  onChange={(event) => {
                    setPerPage(Number(event.target.value));
                    setPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded-md px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-red-600 cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage(1)}
                disabled={pagination.current_page === 1}
                title="Halaman Pertama"
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition text-slate-700 cursor-pointer"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPage((currentPage) => Math.max(currentPage - 1, 1))}
                disabled={pagination.current_page === 1}
                title="Halaman Sebelumnya"
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition text-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 py-1 font-bold text-slate-800">
                {pagination.current_page} / {pagination.last_page}
              </span>
              <button
                type="button"
                onClick={() => setPage((currentPage) => Math.min(currentPage + 1, pagination.last_page))}
                disabled={pagination.current_page === pagination.last_page}
                title="Halaman Selanjutnya"
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition text-slate-700 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPage(pagination.last_page)}
                disabled={pagination.current_page === pagination.last_page}
                title="Halaman Terakhir"
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition text-slate-700 cursor-pointer"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
