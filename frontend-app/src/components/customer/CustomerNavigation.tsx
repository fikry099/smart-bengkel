import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Wrench, History, User } from 'lucide-react';

export const CustomerNavigation: React.FC = () => {
  const tabs = [
    { id: 'home', label: 'Beranda', icon: Home, path: '/customer/dashboard' },
    { id: 'service', label: 'Servis Saya', icon: Wrench, path: '/customer/service' },
    { id: 'history', label: 'Riwayat & Nota', icon: History, path: '/customer/history' },
    { id: 'account', label: 'Akun Saya', icon: User, path: '/customer/account' },
  ] as const;

  return (
    <>
      {/* 1. SIDEBAR NAVIGASI (DESKTOP) */}
      <aside className="hidden md:flex w-64 bg-[#1A1D20] text-white border-r border-slate-800 flex-col justify-between p-6 sticky top-0 h-screen z-40">
        <div className="space-y-8">
          <div className="flex items-center gap-3">
            <img src="/BAS-icon.png" alt="" className="h-10 w-14 rounded-lg bg-white object-cover shadow-sm" />
            <div>
              <h1 className="font-extrabold text-base tracking-tight leading-none uppercase text-white">Bekti Auto</h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide">SOLUTION</p>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold text-red-200 bg-red-950/50 border border-red-800 px-2.5 py-1 rounded-md tracking-wider uppercase block w-max mb-3">
              PORTAL PELANGGAN
            </span>
            <p className="text-xs text-slate-400 font-medium px-2">Menu Utama</p>
          </div>

          <nav className="space-y-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.id}
                  to={tab.path}
                  end={tab.id === 'home'}
                  className={({ isActive }) => `w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs transition ${
                    isActive
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

      </aside>

      {/* 2. BOTTOM BAR NAVIGASI (MOBILE) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-2.5 px-4 flex justify-around items-center z-50 shadow-lg">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.id}
              to={tab.path}
              end={tab.id === 'home'}
              className={({ isActive }) => `flex flex-col items-center gap-1 text-[10px] font-bold transition ${
                isActive ? 'text-red-600 scale-105' : 'text-slate-400 hover:text-slate-900'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}

      </nav>
    </>
  );
};