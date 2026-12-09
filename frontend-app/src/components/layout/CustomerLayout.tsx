import React from 'react';
import { Outlet } from 'react-router-dom';
import { CustomerHeader } from '../customer/CustomerHeader';
import { CustomerNavigation } from '../customer/CustomerNavigation';

export const CustomerLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F4F5F3] text-slate-900 font-sans selection:bg-red-600 selection:text-white">
      {/* Buang max-w-6xl agar tata letak memenuhi seluruh lebar layar desktop */}
      <div className="w-full min-h-screen bg-[#F4F5F3] flex flex-col md:flex-row relative">
        <div aria-hidden="true" className="workshop-light pointer-events-none absolute inset-0 z-0" />
        
        {/* Sidebar Navigasi (Desktop) / Bottom Nav (Mobile) */}
        <CustomerNavigation />

        {/* Area Konten Utama melempar ke kanan secara penuh */}
        <div className="relative z-10 flex-1 flex flex-col min-w-0 pb-20 md:pb-6">
          <CustomerHeader />

          <main className="flex-1 p-4 md:p-8 overflow-y-auto">
            {/* Buang max-w-3xl agar card & form membentang penuh sesuai lebar viewport */}
            <div className="w-full space-y-6">
              <Outlet />
            </div>
          </main>
        </div>

      </div>
    </div>
  );
};