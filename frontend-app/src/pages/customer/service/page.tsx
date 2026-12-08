import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, MessageCircle } from 'lucide-react';
import { fetchActiveServices, getServiceStatusLabel } from '../../../services/customer';
import type { CustomerServiceOrder } from '../../../services/customer';
import { CustomerPageShell } from '../../../components/customer/CustomerPageShell';
import { getWorkshopWorkflowStageId } from '../../../components/workshop/workshopStages';

const formatCurrency = (amount: string | number) =>
  `Rp ${Number(amount).toLocaleString('id-ID')}`;

const serviceSteps = [
  { id: 'diagnosis', label: 'Pemeriksaan', description: 'Kondisi kendaraan dan keluhan diperiksa.' },
  { id: 'waiting_acc', label: 'Persetujuan', description: 'Menunggu konfirmasi estimasi dari Anda.' },
  { id: 'in_progress', label: 'Pengerjaan', description: 'Servis dilakukan sesuai pekerjaan yang disetujui.' },
  { id: 'ready', label: 'Siap diambil', description: 'Pengerjaan selesai dan kendaraan siap ditindaklanjuti.' },
] as const;

const ServiceProgress: React.FC<{ status: string }> = ({ status }) => {
  const activeStageId = getWorkshopWorkflowStageId(status);
  const activeStageIndex = serviceSteps.findIndex((step) => step.id === activeStageId);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="font-extrabold text-slate-900">Tahapan servis</h3>
        <p className="mt-1 text-xs text-slate-500">Status diperbarui oleh tim bengkel.</p>
      </div>
      <ol className="space-y-4">
        {serviceSteps.map((step, index) => {
          const isComplete = index < activeStageIndex;
          const isActive = index === activeStageIndex;

          return (
            <li key={step.id} className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isComplete
                    ? 'bg-red-600 text-white'
                    : isActive
                      ? 'border-2 border-red-600 bg-red-50 text-red-700'
                      : 'bg-slate-100 text-slate-400'
                }`}
              >
                {isComplete ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <div>
                <p className={`text-sm font-bold ${isActive ? 'text-red-700' : 'text-slate-800'}`}>
                  {step.label}
                  {isActive && <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide">Saat ini</span>}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{step.description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export const CustomerServicePage: React.FC = () => {
  const [orders, setOrders] = useState<CustomerServiceOrder[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchActiveServices()
      .then(setOrders)
      .catch(() => setError('Progres servis belum dapat dimuat. Silakan coba kembali.'))
      .finally(() => setLoading(false));
  }, []);

  const selectedOrder = orders.find((order) => order.id === selectedOrderId)
    ?? (orders.length === 1 ? orders[0] : undefined);

  return (
    <CustomerPageShell
      title="Progres servis"
      description="Pantau status, rincian pekerjaan, dan estimasi kendaraan Anda."
    >
      {loading ? (
        <p className="bg-white border border-slate-200 rounded-2xl p-5 text-sm text-slate-500 shadow-sm">Memuat detail servis...</p>
      ) : error ? (
        <p role="alert" className="bg-red-50 border border-red-200 rounded-2xl p-5 text-sm text-red-700">{error}</p>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-900">Tidak ada servis aktif</h3>
          <p className="text-sm text-slate-500 mt-1">Jika servis baru saja selesai, silakan lihat menu Riwayat & Nota.</p>
          <a
            href="https://wa.me/628123456789?text=Saya%20ingin%20menanyakan%20jadwal%20servis."
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-red-600 hover:text-red-700"
          >
            Tanyakan jadwal servis <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      ) : orders.length > 1 && !selectedOrder ? (
        <section className="space-y-4">
          <div>
            <h3 className="font-extrabold text-slate-900">Pilih servis yang ingin dipantau</h3>
            <p className="mt-1 text-sm text-slate-500">{orders.length} servis aktif untuk akun Anda.</p>
          </div>
          <div className="space-y-3">
            {orders.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => setSelectedOrderId(order.id)}
                className="group w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-red-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="truncate font-extrabold text-slate-900">{order.vehicle?.brand_model || 'Kendaraan'}</h4>
                        <p className="mt-1 break-all font-mono text-xs text-slate-500">{order.plate_number} • {order.order_code}</p>
                      </div>
                      <span className="shrink-0 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
                        {getServiceStatusLabel(order.status)}
                      </span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      Keluhan: {order.initial_complaint}
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-red-600" />
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : selectedOrder ? (
        <div className="space-y-5">
          {orders.length > 1 && (
            <button
              type="button"
              onClick={() => setSelectedOrderId(null)}
              className="inline-flex items-center gap-2 text-sm font-bold text-red-600 transition hover:text-red-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke daftar servis
            </button>
          )}
          <article className="space-y-5">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-slate-900">{selectedOrder.vehicle?.brand_model || 'Kendaraan'}</h3>
                  <p className="text-xs text-slate-500 font-mono mt-1">{selectedOrder.order_code} • {selectedOrder.plate_number}</p>
                  {selectedOrder.current_mileage_km != null && (
                    <p className="text-xs text-slate-500 mt-1">{Number(selectedOrder.current_mileage_km).toLocaleString('id-ID')} km</p>
                  )}
                </div>
                <span className="bg-red-50 text-red-700 border border-red-200 text-xs font-bold px-3 py-1.5 rounded-full">
                  {getServiceStatusLabel(selectedOrder.status)}
                </span>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <div>
                  <p className="text-xs font-bold text-slate-700">Keluhan awal</p>
                  <p className="text-sm text-slate-600 mt-1">{selectedOrder.initial_complaint}</p>
                </div>
                {(selectedOrder.inspection_notes || selectedOrder.additional_notes) && (
                  <div>
                    <p className="text-xs font-bold text-slate-700">Catatan pemeriksaan</p>
                    <p className="text-sm text-slate-600 mt-1">{selectedOrder.inspection_notes || selectedOrder.additional_notes}</p>
                  </div>
                )}
                {selectedOrder.estimated_completion_date && (
                  <div>
                    <p className="text-xs font-bold text-slate-700">Perkiraan selesai</p>
                    <p className="text-sm text-slate-600 mt-1">
                      {new Date(selectedOrder.estimated_completion_date).toLocaleString('id-ID')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <ServiceProgress status={selectedOrder.status} />

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-extrabold text-slate-900">Rincian pekerjaan dan estimasi</h3>
              {selectedOrder.items.length === 0 ? (
                <p className="text-sm text-slate-500">Rincian pekerjaan belum tersedia.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="py-3 flex justify-between gap-4 text-sm">
                      <div>
                        <p className="font-semibold text-slate-800">{item.item_name}</p>
                        <p className="text-xs text-slate-500">{item.quantity} × {formatCurrency(item.price)}</p>
                      </div>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(Number(item.price) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="border-t border-slate-100 pt-3 flex justify-between font-extrabold text-slate-900">
                <span>Total estimasi</span>
                <span>{formatCurrency(selectedOrder.total_amount)}</span>
              </div>
              <p className="text-xs text-slate-500">
                Konfirmasi pekerjaan dan estimasi dilakukan oleh admin melalui WhatsApp.
              </p>
            </div>

            <a
              href={`https://wa.me/628123456789?text=${encodeURIComponent(`Saya ingin menanyakan progres servis ${selectedOrder.order_code} (${selectedOrder.plate_number}).`)}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 transition hover:bg-red-100"
            >
              <span>
                <span className="block text-sm font-bold">Ada pertanyaan tentang servis ini?</span>
                <span className="mt-1 block text-xs">Hubungi bengkel melalui WhatsApp.</span>
              </span>
              <MessageCircle className="h-5 w-5 shrink-0" />
            </a>
          </article>
        </div>
      ) : null}
    </CustomerPageShell>
  );
};
