import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CarFront, FileText, MessageCircle, Wrench } from 'lucide-react';
import { fetchActiveServices, getServiceStatusLabel } from '../../../services/customer';
import type { CustomerServiceOrder } from '../../../services/customer';
import { CustomerPageShell } from '../../../components/customer/CustomerPageShell';
import { CustomerPromoCarousel } from '../../../components/customer/CustomerPromoCarousel';

export const CustomerHomePage: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<CustomerServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchActiveServices()
      .then(setOrders)
      .catch(() => setError('Progres servis belum dapat dimuat. Silakan coba kembali.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <CustomerPageShell
      title="Ringkasan servis"
      description="Pantau progres servis dan akses informasi kendaraan Anda."
    >
      <CustomerPromoCarousel
        onNavigate={(tab) => navigate(tab === 'service' ? '/customer/service' : '/customer/history')}
      />

      <div className="grid items-start gap-5 xl:grid-cols-3">
        <section className="space-y-3 xl:col-span-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">Servis berjalan</h3>
            <p className="mt-1 text-xs text-slate-500">Informasi terkini untuk kendaraan Anda.</p>
          </div>
          {loading ? (
            <p className="bg-white border border-slate-200 rounded-2xl p-5 text-sm text-slate-500 shadow-sm">Memuat progres servis...</p>
          ) : error ? (
            <p role="alert" className="bg-red-50 border border-red-200 rounded-2xl p-5 text-sm text-red-700">{error}</p>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <h4 className="font-bold text-slate-900">Tidak ada servis yang sedang berjalan</h4>
              <p className="text-sm text-slate-500 mt-1">Riwayat servis yang sudah selesai tersedia di menu Riwayat & Nota.</p>
              <a
                href="https://wa.me/628123456789?text=Saya%20ingin%20menanyakan%20jadwal%20servis."
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-red-600 hover:text-red-700"
              >
                Tanyakan jadwal servis <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <article key={order.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <h4 className="text-base font-extrabold text-slate-900">{order.vehicle?.brand_model || 'Kendaraan'}</h4>
                      <p className="text-xs text-slate-500 font-mono mt-1">{order.plate_number} • {order.order_code}</p>
                    </div>
                    <span className="h-fit bg-red-50 text-red-700 border border-red-200 text-xs font-bold px-3 py-1.5 rounded-full">
                      {getServiceStatusLabel(order.status)}
                    </span>
                  </div>
                  <div className="border-t border-slate-100 pt-4">
                    <p className="text-xs font-bold text-slate-700">Keluhan awal</p>
                    <p className="text-sm text-slate-600 mt-1">{order.initial_complaint}</p>
                  </div>
                </article>
              ))}
              <Link
                to="/customer/service"
                className="inline-flex items-center gap-1 text-sm font-bold text-red-600 hover:text-red-700 hover:underline"
              >
                Lihat detail semua progres <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </section>

        <div className="space-y-5">
          <section className="space-y-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Akses cepat</h3>
              <p className="mt-1 text-xs text-slate-500">Buka informasi yang sering Anda perlukan.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/customer/history"
                className="group flex min-h-28 flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-red-200 hover:shadow-md"
              >
                <FileText className="h-5 w-5 text-red-600" />
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">Riwayat & Nota</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-red-600" />
                </span>
              </Link>
              <Link
                to="/customer/account"
                className="group flex min-h-28 flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-red-200 hover:shadow-md"
              >
                <CarFront className="h-5 w-5 text-red-600" />
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">Kendaraan Saya</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-red-600" />
                </span>
              </Link>
            </div>
          </section>

          <a
            href="https://wa.me/628123456789"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#1A1D20] p-5 text-white shadow-sm transition hover:bg-slate-800"
          >
            <span className="flex items-center gap-3">
              <MessageCircle className="h-5 w-5 text-red-400" />
              <span>
                <span className="block text-sm font-bold">Butuh bantuan?</span>
                <span className="mt-1 block text-xs text-slate-300">Hubungi bengkel melalui WhatsApp.</span>
              </span>
            </span>
            <Wrench className="h-5 w-5 shrink-0 text-slate-300" />
          </a>
        </div>
      </div>
    </CustomerPageShell>
  );
};