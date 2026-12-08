import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CarFront,
  Download,
  Search,
  Wallet,
} from 'lucide-react';
import { fetchServiceHistory } from '../../../services/customer';
import type { CustomerServiceOrder } from '../../../services/customer';
import { CustomerPageShell } from '../../../components/customer/CustomerPageShell';
import { useAuth } from '../../../context/AuthContext';
import { showToast } from '../../../utils/swalHelper';

const formatCurrency = (amount: string | number) =>
  `Rp ${Number(amount).toLocaleString('id-ID')}`;

const formatDate = (value?: string | null) => {
  if (!value) return '-';

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
};

const paymentMethodLabels: Record<string, string> = {
  CASH: 'Tunai',
  TRANSFER: 'Transfer bank',
  QRIS: 'QRIS',
};

const DetailField: React.FC<{ label: string; value?: React.ReactNode }> = ({ label, value }) => (
  <div className="min-w-0">
    <p className="text-xs font-semibold text-slate-500">{label}</p>
    <p className="mt-1 break-words text-sm font-semibold text-slate-800">{value || '-'}</p>
  </div>
);

export const CustomerHistoryPage: React.FC = () => {
  const { customerUser } = useAuth();
  const [history, setHistory] = useState<CustomerServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [downloadingReceipt, setDownloadingReceipt] = useState(false);

  useEffect(() => {
    fetchServiceHistory()
      .then(setHistory)
      .catch(() => setError('Riwayat servis belum dapat dimuat. Silakan coba kembali.'))
      .finally(() => setLoading(false));
  }, []);

  const query = search.trim().toLowerCase();
  const filteredHistory = history.filter((order) => {
    if (!query) return true;

    return [order.order_code, order.plate_number, order.vehicle?.brand_model ?? '']
      .some((value) => value.toLowerCase().includes(query));
  });
  const selectedOrder = history.find((order) => order.id === selectedOrderId);
  const selectedAdditionalCost = selectedOrder
    ? Number(selectedOrder.additional_cost ?? selectedOrder.difficulty_surcharge ?? 0)
    : 0;
  const completedHistory = history.filter((order) => order.status === 'COMPLETED');
  const cancelledCount = history.filter((order) => order.status === 'CANCELLED').length;
  const totalCost = completedHistory.reduce((total, order) => total + Number(order.total_amount), 0);

  const handleDownloadReceipt = async () => {
    if (!selectedOrder || selectedOrder.status !== 'COMPLETED' || downloadingReceipt) return;

    setDownloadingReceipt(true);
    try {
      const { downloadWorkshopReceiptPdf } = await import('../../../utils/workshopReceiptPdf');
      await downloadWorkshopReceiptPdf({
        ...selectedOrder,
        customer: {
          name: customerUser?.name || '',
          whatsapp_number: customerUser?.whatsapp_number || '',
          address: selectedOrder.customer_address || customerUser?.address || '',
        },
      });
      showToast('success', 'Nota PDF Siap', 'Nota servis berhasil diunduh.');
    } catch {
      showToast(
        'error',
        'Gagal Membuat Nota',
        'File PDF tidak dapat dibuat. Muat ulang halaman, lalu coba unduh kembali.',
      );
    } finally {
      setDownloadingReceipt(false);
    }
  };

  return (
    <CustomerPageShell
      title="Riwayat servis"
      description="Pilih servis untuk melihat rincian pekerjaan dan mengunduh nota."
    >
      {loading ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
          Memuat riwayat servis...
        </p>
      ) : error ? (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </p>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3" aria-label="Ringkasan riwayat">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <CarFront className="h-5 w-5 text-red-600" />
              <p className="mt-3 text-2xl font-black text-slate-900">{completedHistory.length}</p>
              <p className="mt-1 text-xs font-semibold text-slate-500">Servis selesai</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <Wallet className="h-5 w-5 text-red-600" />
              <p className="mt-3 text-lg font-black text-slate-900">{formatCurrency(totalCost)}</p>
              <p className="mt-1 text-xs font-semibold text-slate-500">Total biaya tercatat</p>
            </div>
          </section>
          {cancelledCount > 0 && (
            <p className="text-xs text-slate-500">
              {cancelledCount} servis dibatalkan. Estimasinya tidak dihitung sebagai biaya servis selesai.
            </p>
          )}

          {history.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">Belum ada riwayat servis</h3>
              <p className="mt-1 text-sm text-slate-500">Servis yang selesai atau dibatalkan akan muncul di sini.</p>
              <Link
                  to="/customer/service"
                  className="mt-4 text-sm font-bold text-red-600 hover:text-red-700"
                >
                  Lihat servis aktif
              </Link>
            </div>
          ) : selectedOrder ? (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(null)}
                  className="inline-flex items-center gap-2 text-sm font-bold text-red-600 transition hover:text-red-700"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Kembali ke riwayat
                </button>
                {selectedOrder.status === 'COMPLETED' && (
                  <button
                    type="button"
                    onClick={handleDownloadReceipt}
                    disabled={downloadingReceipt}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" />
                    {downloadingReceipt ? 'Menyiapkan nota...' : 'Unduh Nota PDF'}
                  </button>
                )}
              </div>

              <article className="space-y-4">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {selectedOrder.vehicle?.brand_model || 'Kendaraan'}
                      </h3>
                      <p className="mt-1 font-mono text-xs text-slate-500">
                        {selectedOrder.plate_number} • {selectedOrder.order_code}
                      </p>
                    </div>
                    <span className={`h-fit rounded-full px-3 py-1.5 text-xs font-bold ${
                      selectedOrder.status === 'CANCELLED'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-[#1A1D20] text-white'
                    }`}>
                      {selectedOrder.status === 'CANCELLED' ? 'Dibatalkan' : 'Selesai'}
                    </span>
                  </div>

                  <div className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailField label="Nama pelanggan" value={customerUser?.name} />
                    <DetailField label="Nomor WhatsApp" value={customerUser?.whatsapp_number} />
                    <DetailField label="Alamat saat servis" value={selectedOrder.customer_address || customerUser?.address} />
                    <DetailField label="Tanggal order" value={formatDate(selectedOrder.created_at)} />
                    <DetailField label="Pembaruan terakhir" value={formatDate(selectedOrder.updated_at)} />
                    <DetailField label="Tanggal pembayaran" value={formatDate(selectedOrder.paid_at)} />
                    <DetailField label="Metode pembayaran" value={
                      selectedOrder.payment_method
                        ? paymentMethodLabels[selectedOrder.payment_method] || selectedOrder.payment_method
                        : 'Belum tercatat'
                    } />
                    {selectedOrder.vehicle?.brand_model && (
                      <DetailField label="Kendaraan" value={selectedOrder.vehicle.brand_model} />
                    )}
                    {selectedOrder.current_mileage_km != null && (
                      <DetailField
                        label="Kilometer saat servis"
                        value={`${Number(selectedOrder.current_mileage_km).toLocaleString('id-ID')} km`}
                      />
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h4 className="font-extrabold text-slate-900">Informasi servis</h4>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <DetailField label="Keluhan awal" value={selectedOrder.initial_complaint} />
                    <DetailField label="Catatan pemeriksaan" value={selectedOrder.inspection_notes} />
                    <DetailField label="Catatan tambahan mekanik" value={selectedOrder.additional_notes} />
                    <DetailField label="Persetujuan pelanggan" value={selectedOrder.user_acc_notes} />
                    <DetailField label="Batas anggaran" value={
                      selectedOrder.user_budget_limit != null
                        ? formatCurrency(selectedOrder.user_budget_limit)
                        : undefined
                    } />
                    <DetailField label="Perkiraan hari pengerjaan" value={
                      selectedOrder.estimated_days != null ? `${selectedOrder.estimated_days} hari` : undefined
                    } />
                    <DetailField label="Perkiraan selesai" value={formatDate(selectedOrder.estimated_completion_date)} />
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h4 className="font-extrabold text-slate-900">Rincian pekerjaan dan biaya</h4>
                  {selectedOrder.items.length > 0 ? (
                    <div className="mt-3 divide-y divide-slate-100">
                      {selectedOrder.items.map((item) => (
                        <div key={item.id} className="flex justify-between gap-4 py-3 text-sm">
                          <div className="min-w-0">
                            <p className="break-words font-semibold text-slate-800">{item.item_name}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {['service', 'jasa'].includes((item.item_type || '').toLowerCase()) ? 'Jasa' : 'Barang'} · {item.quantity} × {formatCurrency(item.price)}
                            </p>
                          </div>
                          <span className="shrink-0 font-bold text-slate-900">
                            {formatCurrency(Number(item.subtotal ?? Number(item.price) * item.quantity))}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">Rincian item tidak tersedia.</p>
                  )}
                  {selectedOrder.approved_items?.some((item) => item.is_approved === false) && (
                    <div className="mt-3 border-t border-slate-100 pt-3">
                      <p className="text-xs font-bold text-slate-700">Pekerjaan yang tidak disetujui</p>
                      <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-600">
                        {selectedOrder.approved_items
                          .filter((item) => item.is_approved === false)
                          .map((item, index) => (
                            <li key={item.id ?? `${item.item_name}-${index}`}>{item.item_name || 'Item servis'}</li>
                          ))}
                      </ul>
                    </div>
                  )}

                  {selectedAdditionalCost > 0 && (
                    <div className="flex justify-between gap-4 border-t border-slate-100 py-3 text-sm">
                      <span className="text-slate-700">
                        Biaya tambahan{selectedOrder.additional_cost_reason ? `: ${selectedOrder.additional_cost_reason}` : ''}
                      </span>
                      <span className="shrink-0 font-semibold text-slate-900">
                        {formatCurrency(selectedAdditionalCost)}
                      </span>
                    </div>
                  )}

                  <div className="mt-1 flex justify-between gap-3 border-t border-slate-100 pt-4 font-extrabold text-slate-900">
                    <span>{selectedOrder.status === 'CANCELLED' ? 'Estimasi saat dibatalkan' : 'Total'}</span>
                    <span>{formatCurrency(selectedOrder.total_amount)}</span>
                  </div>

                  {selectedOrder.status === 'COMPLETED' && (
                    <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                      <DetailField label="Nominal diterima" value={
                        selectedOrder.amount_received != null
                          ? formatCurrency(selectedOrder.amount_received)
                          : undefined
                      } />
                      <DetailField label="Kembalian" value={
                        selectedOrder.change_amount != null
                          ? formatCurrency(selectedOrder.change_amount)
                          : undefined
                      } />
                      <DetailField label="Referensi pembayaran" value={selectedOrder.payment_reference} />
                    </div>
                  )}
                </section>

                {selectedOrder.status === 'CANCELLED' && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Servis ini dibatalkan. Nilai yang ditampilkan adalah estimasi, bukan biaya yang dibayarkan.
                  </p>
                )}
              </article>
            </section>
          ) : (
            <>
              <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setSelectedOrderId(null);
                  }}
                  placeholder="Cari nomor polisi atau kode servis"
                  aria-label="Cari riwayat servis"
                  className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />
              </label>

              {filteredHistory.length ? (
                <div className="space-y-3">
                  {filteredHistory.map((order) => (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => setSelectedOrderId(order.id)}
                      className="group w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-red-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                    >
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="truncate font-extrabold text-slate-900">
                                {order.vehicle?.brand_model || 'Kendaraan'}
                              </h3>
                              <p className="mt-1 break-all font-mono text-xs text-slate-500">
                                {order.plate_number} • {order.order_code}
                              </p>
                            </div>
                            <span className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                              order.status === 'CANCELLED'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-[#1A1D20] text-white'
                            }`}>
                              {order.status === 'CANCELLED' ? 'Dibatalkan' : 'Selesai'}
                            </span>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                              <CalendarDays className="h-3.5 w-3.5" />
                              {formatDate(order.paid_at || order.updated_at)}
                            </span>
                            <span className="font-extrabold text-slate-900">
                              {formatCurrency(order.total_amount)}
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-red-600" />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
                  Tidak ada riwayat yang cocok dengan pencarian.
                </div>
              )}
            </>
          )}
        </>
      )}
    </CustomerPageShell>
  );
};
