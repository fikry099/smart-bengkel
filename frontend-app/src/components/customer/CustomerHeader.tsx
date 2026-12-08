import React from 'react';
import { Bell } from 'lucide-react';

interface Props {
  badge?: string;
}

export const CustomerHeader: React.FC<Props> = ({ badge = 'PORTAL PELANGGAN' }) => {
  return (
    <header className="p-4 md:px-8 md:py-5 bg-white border-b border-slate-200/90 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      <div className="flex items-center gap-2.5 md:hidden">
        <img src="/BAS-icon.png" alt="" className="h-9 w-12 rounded-lg bg-white object-cover" />
        <div>
          <h1 className="font-extrabold text-sm tracking-tight uppercase leading-none text-slate-900">Bekti Auto</h1>
          <p className="text-[9px] text-slate-400 font-medium tracking-wide">SOLUTION</p>
        </div>
      </div>

      <div className="hidden md:block">
        <h2 className="font-extrabold text-base text-slate-900">Bengkel Mobil Injeksi Spesialis Nissan & Umum</h2>
        <p className="text-xs text-slate-400">Pantau progres, estimasi, dan riwayat perbaikan Anda</p>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden sm:inline-block bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold px-2.5 py-1 rounded-md">
          {badge}
        </span>
        <button className="p-2 text-slate-700 hover:text-red-600 hover:bg-red-50 rounded-full transition relative">
          <Bell className="w-5 h-5" />
          <span className="w-2 h-2 bg-red-600 rounded-full absolute top-1.5 right-1.5"></span>
        </button>

      </div>
    </header>
  );
};