import React, { useState, useRef, useEffect } from 'react';
import { isAxiosError } from 'axios';
import { User, LogOut, ChevronDown, Bell, KeyRound, Save, X } from 'lucide-react';
import Swal from 'sweetalert2';
import API from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface HeaderNavbarProps {
  user: any;
}

const getRequestErrorMessage = (error: unknown, fallback: string): string => {
  if (isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(error)) {
    const validationMessage = Object.values(error.response?.data?.errors ?? {}).flat().join(' ');
    return validationMessage || error.response?.data?.message || fallback;
  }

  return error instanceof Error ? error.message : fallback;
};

export const HeaderNavbar: React.FC<HeaderNavbarProps> = ({ user }) => {
  const { updateAdmin } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [accountSettingsOpen, setAccountSettingsOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Tutup dropdown jika klik di luar area profil
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!accountSettingsOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountSettingsOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [accountSettingsOpen]);

  const openAccountSettings = () => {
    setProfileName(user?.name ?? '');
    setProfileEmail(user?.email ?? '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setProfileError(null);
    setProfileSuccess(null);
    setPasswordError(null);
    setPasswordSuccess(null);
    setDropdownOpen(false);
    setAccountSettingsOpen(true);
  };

  const handleUpdateProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileSaving(true);
    setProfileError(null);
    setProfileSuccess(null);

    try {
      const response = await API.put<{ message: string; user: { id: number; name: string; email: string } }>(
        '/profile',
        { name: profileName.trim(), email: profileEmail.trim() },
      );
      updateAdmin(response.data.user);
      setProfileSuccess(response.data.message);
    } catch (error) {
      setProfileError(getRequestErrorMessage(error, 'Profil akun gagal diperbarui.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordSaving(true);
    setPasswordError(null);
    setPasswordSuccess(null);

    try {
      const response = await API.put<{ message: string }>('/change-password', {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(response.data.message);
    } catch (error) {
      setPasswordError(getRequestErrorMessage(error, 'Kata sandi gagal diubah.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleLogout = async () => {
    Swal.fire({
      title: 'Keluar dari Sistem?',
      text: 'Anda harus login kembali untuk mengakses panel POS Admin.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#212624',
      confirmButtonText: 'Ya, Logout',
      cancelButtonText: 'Batal',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await API.post('/logout');
        } catch (err) {
          // Abaikan error jika token kadaluarsa
        } finally {
          localStorage.removeItem('token');
          window.location.href = '/login';
        }
      }
    });
  };

  return (
    <header className={`h-16 bg-white border-b border-slate-200/90 px-6 flex items-center justify-between sticky top-0 ${
      accountSettingsOpen ? 'z-[70]' : 'z-30'
    } shadow-xs`}>
      {/* Kiri: Status & Info System */}
      <div className="flex items-center gap-3">
        <span className="hidden md:inline-block text-xs font-semibold text-slate-400">
          Internal Workshop Suite
        </span>
      </div>

      {/* Kanan: Lonceng Notifikasi & Dropdown Profil */}
      <div className="flex items-center gap-4">
        <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition relative">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-600 rounded-full"></span>
        </button>

        <div className="h-6 w-px bg-slate-200"></div>

        {/* User Avatar & Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-slate-100 transition focus:outline-hidden"
          >
            <div className="w-8 h-8 rounded-xl bg-slate-900 text-red-500 font-black text-xs flex items-center justify-center shadow-xs border border-slate-700">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-xs font-extrabold text-slate-900 leading-tight">
                {user?.name || 'Owner - Bekti Auto'}
              </p>
              <p className="text-[10px] font-semibold text-slate-400 capitalize">
                {user?.role || 'Administrator'}
              </p>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Popover Menu Dropdown */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-xs">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="font-extrabold text-slate-900">{user?.name || 'Owner - Bekti Auto'}</p>
                <p className="text-[10px] text-slate-400">{user?.email || 'admin@bektiauto.com'}</p>
              </div>

              <div className="py-1">
                <button
                  onClick={openAccountSettings}
                  className="w-full px-4 py-2 text-left font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition cursor-pointer"
                >
                  <User className="w-4 h-4 text-slate-400" />
                  <span>Pengaturan Akun</span>
                </button>
              </div>

              <div className="border-t border-slate-100 pt-1">
                <button
                  onClick={handleLogout}
                  className="w-full px-4 py-2 text-left font-bold text-red-600 hover:bg-red-50 flex items-center gap-2 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-red-500" />
                  <span>Keluar Sistem (Logout)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {accountSettingsOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAccountSettingsOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-account-settings-title"
            className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="admin-account-settings-title" className="text-base font-extrabold text-slate-900">
                  Pengaturan Akun
                </h2>
                <p className="mt-1 text-xs text-slate-500">Perbarui profil dan keamanan akun admin.</p>
              </div>
              <button
                type="button"
                aria-label="Tutup pengaturan akun"
                onClick={() => setAccountSettingsOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[calc(100vh-8rem)] space-y-5 overflow-y-auto p-5">
              <form onSubmit={handleUpdateProfile} className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <User className="h-4 w-4 text-slate-500" />
                  Profil Admin
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-600">Nama</span>
                    <input
                      type="text"
                      autoComplete="name"
                      value={profileName}
                      onChange={(event) => setProfileName(event.target.value)}
                      maxLength={255}
                      required
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-600">Email</span>
                    <input
                      type="email"
                      autoComplete="email"
                      value={profileEmail}
                      onChange={(event) => setProfileEmail(event.target.value)}
                      maxLength={255}
                      required
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
                    />
                  </label>
                </div>
                {profileError && <p role="alert" className="text-xs font-medium text-red-600">{profileError}</p>}
                {profileSuccess && <p role="status" className="text-xs font-medium text-emerald-700">{profileSuccess}</p>}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {profileSaving ? 'Menyimpan...' : 'Simpan Profil'}
                  </button>
                </div>
              </form>

              <form onSubmit={handleChangePassword} className="space-y-3 border-t border-slate-100 pt-5">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <KeyRound className="h-4 w-4 text-slate-500" />
                  Ubah Kata Sandi
                </h3>
                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">Kata sandi saat ini</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-600">Kata sandi baru</span>
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      minLength={8}
                      required
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-600">Konfirmasi kata sandi baru</span>
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      minLength={8}
                      required
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
                    />
                  </label>
                </div>
                {passwordError && <p role="alert" className="text-xs font-medium text-red-600">{passwordError}</p>}
                {passwordSuccess && <p role="status" className="text-xs font-medium text-emerald-700">{passwordSuccess}</p>}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    {passwordSaving ? 'Mengubah...' : 'Ubah Kata Sandi'}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      )}
    </header>
  );
};