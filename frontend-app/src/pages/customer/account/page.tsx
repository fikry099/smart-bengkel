import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { CarFront, LogOut, MapPin, MessageCircle, Pencil, Plus, Save, User, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAuth } from '../../../context/AuthContext';
import {
  createCustomerVehicle,
  fetchCustomerProfile,
  requestCustomerPhoneChangeOtp,
  updateCustomerProfile,
  updateCustomerVehicle,
} from '../../../services/customer';
import type {
  CustomerProfile,
  CustomerProfileInput,
  CustomerVehicle,
  CustomerVehicleInput,
} from '../../../services/customer';
import { CustomerPageShell } from '../../../components/customer/CustomerPageShell';
import { showToast } from '../../../utils/swalHelper';

interface CustomerApiError {
  message?: string;
  errors?: Record<string, string[]>;
}

interface VehicleDraft extends Omit<CustomerVehicleInput, 'year' | 'transmission'> {
  id: number | null;
  year: number | '';
  transmission: 'AT' | 'MT' | 'CVT' | '';
}

const normalizePhone = (value: string) => {
  let digits = value.replace(/\D/g, '');

  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
};

const getRequestError = (
  error: unknown,
  fallback: string,
): { message: string; fieldErrors: Record<string, string> } => {
  if (!axios.isAxiosError<CustomerApiError>(error)) {
    return { message: fallback, fieldErrors: {} };
  }

  if (!error.response) {
    return { message: 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.', fieldErrors: {} };
  }

  const fieldErrors: Record<string, string> = {};
  Object.entries(error.response.data.errors ?? {}).forEach(([field, messages]) => {
    if (messages[0]) fieldErrors[field] = messages[0];
  });

  return {
    message: Object.keys(fieldErrors).length
      ? fallback
      : error.response.data.message || fallback,
    fieldErrors,
  };
};

export const CustomerAccountPage: React.FC = () => {
  const { customerUser, logoutCustomer, updateCustomer } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState({ name: '', whatsapp_number: '' });
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);
  const [phoneChangeOtp, setPhoneChangeOtp] = useState('');
  const [phoneChangeOtpSent, setPhoneChangeOtpSent] = useState(false);
  const [isRequestingPhoneOtp, setIsRequestingPhoneOtp] = useState(false);
  const [phoneChangeOtpError, setPhoneChangeOtpError] = useState<string | null>(null);
  const [debugPhoneOtp, setDebugPhoneOtp] = useState<string | null>(null);
  const [vehicleDraft, setVehicleDraft] = useState<VehicleDraft>({
    id: null,
    plate_number: '',
    brand_model: '',
    year: '',
    transmission: '',
  });
  const [isVehicleFormOpen, setIsVehicleFormOpen] = useState(false);
  const [isSavingVehicle, setIsSavingVehicle] = useState(false);
  const [vehicleErrors, setVehicleErrors] = useState<Record<string, string>>({});
  const [vehicleSaveError, setVehicleSaveError] = useState<string | null>(null);

  useEffect(() => {
    fetchCustomerProfile()
      .then(setProfile)
      .catch(() => setError('Data akun belum dapat dimuat. Silakan coba kembali.'));
  }, []);

  const customerName = profile?.name || customerUser?.name || 'Pelanggan';
  const phoneDigits = (profile?.whatsapp_number || customerUser?.whatsapp_number || '').replace(/\D/g, '');
  const localPhone = phoneDigits.startsWith('62') ? phoneDigits.slice(2) : phoneDigits.replace(/^0/, '');
  const phoneIsChanging = normalizePhone(profile?.whatsapp_number || customerUser?.whatsapp_number || '')
    !== normalizePhone(profileDraft.whatsapp_number);
  const profileSubmitLabel = isRequestingPhoneOtp
    ? 'Mengirim kode...'
    : isSavingProfile
      ? 'Menyimpan...'
      : phoneIsChanging && !phoneChangeOtpSent
        ? 'Kirim kode verifikasi'
        : 'Simpan profil';

  const startProfileEdit = () => {
    setProfileDraft({ name: customerName, whatsapp_number: localPhone });
    setProfileErrors({});
    setProfileSaveError(null);
    setPhoneChangeOtp('');
    setPhoneChangeOtpSent(false);
    setPhoneChangeOtpError(null);
    setDebugPhoneOtp(null);
    setIsEditingProfile(true);
  };

  const requestPhoneChangeOtp = async () => {
    setIsRequestingPhoneOtp(true);
    setProfileErrors({});
    setProfileSaveError(null);
    setPhoneChangeOtpError(null);

    try {
      const response = await requestCustomerPhoneChangeOtp(profileDraft.whatsapp_number.trim());
      setPhoneChangeOtp('');
      setPhoneChangeOtpSent(true);
      setDebugPhoneOtp(response.debug_otp);
      showToast('success', 'Kode verifikasi dikirim', response.message);
    } catch (requestError) {
      const details = getRequestError(requestError, 'Kode verifikasi belum dapat dikirim.');
      setProfileErrors(details.fieldErrors);
      setProfileSaveError(details.message);
      showToast('error', 'Gagal mengirim kode verifikasi', details.message);
    } finally {
      setIsRequestingPhoneOtp(false);
    }
  };

  const handleProfileSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const currentPhone = normalizePhone(profile?.whatsapp_number || customerUser?.whatsapp_number || '');
    const requestedPhone = normalizePhone(profileDraft.whatsapp_number);
    const phoneIsChanging = currentPhone !== requestedPhone;

    if (phoneIsChanging && !phoneChangeOtpSent) {
      await requestPhoneChangeOtp();
      return;
    }

    if (phoneIsChanging && !phoneChangeOtp) {
      setPhoneChangeOtpError('Masukkan kode OTP yang dikirim ke nomor baru.');
      return;
    }

    setIsSavingProfile(true);
    setProfileErrors({});
    setProfileSaveError(null);

    try {
      const profileInput: CustomerProfileInput = {
        name: profileDraft.name.trim(),
        whatsapp_number: profileDraft.whatsapp_number.trim(),
      };
      if (phoneIsChanging) profileInput.phone_change_otp = phoneChangeOtp;

      const updatedProfile = await updateCustomerProfile(profileInput);

      setProfile(updatedProfile);
      updateCustomer({
        ...(customerUser ?? {}),
        id: updatedProfile.id,
        name: updatedProfile.name,
        whatsapp_number: updatedProfile.whatsapp_number,
      });
      setIsEditingProfile(false);
      showToast('success', 'Profil diperbarui', 'Nama dan nomor WhatsApp berhasil disimpan.');
    } catch (requestError) {
      const details = getRequestError(requestError, 'Profil belum dapat diperbarui.');
      setProfileErrors(details.fieldErrors);
      setPhoneChangeOtpError(details.fieldErrors.phone_change_otp ?? null);
      setProfileSaveError(details.message);
      showToast('error', 'Gagal memperbarui profil', details.message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const startVehicleAdd = () => {
    setVehicleDraft({ id: null, plate_number: '', brand_model: '', year: '', transmission: '' });
    setVehicleErrors({});
    setVehicleSaveError(null);
    setIsVehicleFormOpen(true);
  };

  const startVehicleEdit = (vehicle: CustomerVehicle) => {
    setVehicleDraft({
      id: vehicle.id,
      plate_number: vehicle.plate_number,
      brand_model: vehicle.brand_model,
      year: vehicle.year ?? '',
      transmission: vehicle.transmission ?? '',
    });
    setVehicleErrors({});
    setVehicleSaveError(null);
    setIsVehicleFormOpen(true);
  };

  const handleVehicleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSavingVehicle(true);
    setVehicleErrors({});
    setVehicleSaveError(null);

    const input: CustomerVehicleInput = {
      plate_number: vehicleDraft.plate_number.trim(),
      brand_model: vehicleDraft.brand_model.trim(),
      year: vehicleDraft.year === '' ? null : vehicleDraft.year,
      transmission: vehicleDraft.transmission || null,
    };

    try {
      const updatedProfile = vehicleDraft.id === null
        ? await createCustomerVehicle(input)
        : await updateCustomerVehicle(vehicleDraft.id, input);

      setProfile(updatedProfile);
      setIsVehicleFormOpen(false);
      showToast(
        'success',
        vehicleDraft.id === null ? 'Mobil ditambahkan' : 'Data mobil diperbarui',
        'Informasi kendaraan berhasil disimpan.',
      );
    } catch (requestError) {
      const details = getRequestError(requestError, 'Data mobil belum dapat disimpan.');
      setVehicleErrors(details.fieldErrors);
      setVehicleSaveError(details.message);
      showToast('error', 'Gagal menyimpan data mobil', details.message);
    } finally {
      setIsSavingVehicle(false);
    }
  };

  const handleLogout = () => {
    Swal.fire({
      title: 'Keluar Portal?',
      text: 'Apakah Anda yakin ingin keluar dari portal pelanggan?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#1A1D20',
      confirmButtonText: 'Ya, Keluar',
      cancelButtonText: 'Batal',
      customClass: {
        popup: 'rounded-2xl font-sans text-xs',
      },
    }).then((result) => {
      if (result.isConfirmed) {
        navigate('/', { replace: true });
        logoutCustomer();
      }
    });
  };

  return (
    <CustomerPageShell title="Akun Saya">
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
        <div className="space-y-5">
          <section className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-red-700 bg-red-600 text-xl font-black text-white">
              {customerName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">{customerName}</h2>
              <p className="mt-1 text-xs text-slate-500">Pelanggan Bekti Auto Solution</p>
              <p className="mt-1 text-xs font-bold text-red-600">ID Pelanggan: {profile?.customer_code || 'Memuat...'}</p>
            </div>
            <button
              type="button"
              onClick={startProfileEdit}
              className="ml-auto inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-red-200 hover:text-red-600"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit profil
            </button>
          </section>

          {isEditingProfile ? (
            <form onSubmit={handleProfileSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-extrabold text-slate-900">Edit profil</h3>
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  aria-label="Batal edit profil"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {profileSaveError && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {profileSaveError}
                </p>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700">Nama</span>
                <input
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={255}
                  value={profileDraft.name}
                  onChange={(event) => {
                    setProfileDraft((current) => ({ ...current, name: event.target.value }));
                    setProfileErrors({});
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                />
                {profileErrors.name && <span className="block text-xs text-red-600">{profileErrors.name}</span>}
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700">Nomor WhatsApp</span>
                <div className="flex overflow-hidden rounded-xl border border-slate-200 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-100">
                  <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-500">+62</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    required
                    value={profileDraft.whatsapp_number}
                    onChange={(event) => {
                      setProfileDraft((current) => ({ ...current, whatsapp_number: event.target.value }));
                      setProfileErrors({});
                      setPhoneChangeOtp('');
                      setPhoneChangeOtpSent(false);
                      setPhoneChangeOtpError(null);
                      setDebugPhoneOtp(null);
                    }}
                    placeholder="8123456789"
                    className="w-full min-w-0 px-3.5 py-3 text-sm text-slate-900 outline-none"
                  />
                </div>
                {profileErrors.whatsapp_number ? (
                  <span className="block text-xs text-red-600">{profileErrors.whatsapp_number}</span>
                ) : (
                  <span className="block text-[11px] text-slate-400">
                    {phoneIsChanging ? 'Nomor baru akan diverifikasi dengan kode OTP.' : 'Nomor ini digunakan untuk menerima kode OTP saat masuk.'}
                  </span>
                )}
              </label>

              {phoneIsChanging && phoneChangeOtpSent && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-slate-700">Kode verifikasi OTP</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={phoneChangeOtp}
                    onChange={(event) => {
                      setPhoneChangeOtp(event.target.value.replace(/\D/g, '').slice(0, 6));
                      setPhoneChangeOtpError(null);
                      setProfileSaveError(null);
                      setProfileErrors((current) => {
                        const next = { ...current };
                        delete next.phone_change_otp;
                        return next;
                      });
                    }}
                    placeholder="6 digit kode"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm tracking-[0.3em] text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                  />
                  {phoneChangeOtpError && <span className="block text-xs text-red-600">{phoneChangeOtpError}</span>}
                  {debugPhoneOtp && (
                    <span className="block text-xs font-semibold text-amber-700">Kode pengembangan: {debugPhoneOtp}</span>
                  )}
                  <button
                    type="button"
                    onClick={requestPhoneChangeOtp}
                    disabled={isRequestingPhoneOtp || isSavingProfile}
                    className="text-xs font-bold text-red-600 transition hover:text-red-700 disabled:opacity-50"
                  >
                    {isRequestingPhoneOtp ? 'Mengirim ulang...' : 'Kirim ulang kode'}
                  </button>
                </label>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile || isRequestingPhoneOtp}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {profileSubmitLabel}
                </button>
              </div>
            </form>
          ) : (
            <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-red-600" />
                <h3 className="font-extrabold text-slate-900">Informasi akun</h3>
              </div>
              <div className="space-y-4 border-t border-slate-100 pt-4">
                <div className="flex items-start gap-3">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">WhatsApp</p>
                    <p className="mt-1 text-sm font-bold text-slate-800">+62 {localPhone || '-'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Alamat</p>
                    <p className="mt-1 text-sm font-bold text-slate-800">
                      {profile ? profile.address || 'Belum ada alamat tersimpan' : error ? 'Alamat belum dapat dimuat' : 'Memuat data akun...'}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          <section className="space-y-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Kendaraan saya</h3>
                <p className="mt-1 text-xs text-slate-500">Tambahkan dan perbarui mobil yang terdaftar.</p>
              </div>
              <button
                type="button"
                onClick={startVehicleAdd}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-700"
              >
                <Plus className="h-4 w-4" />
                Tambah mobil
              </button>
            </div>

            {isVehicleFormOpen && (
              <form onSubmit={handleVehicleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="font-extrabold text-slate-900">
                    {vehicleDraft.id === null ? 'Tambah mobil' : 'Edit data mobil'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsVehicleFormOpen(false)}
                    aria-label="Batal edit mobil"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {vehicleSaveError && (
                  <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {vehicleSaveError}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-slate-700">Merek / model mobil</span>
                  <input
                    type="text"
                    required
                    maxLength={255}
                    value={vehicleDraft.brand_model}
                    onChange={(event) => {
                      setVehicleDraft((current) => ({ ...current, brand_model: event.target.value }));
                      setVehicleErrors({});
                    }}
                    placeholder="Contoh: Nissan X-Trail"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                  />
                  {vehicleErrors.brand_model && <span className="block text-xs text-red-600">{vehicleErrors.brand_model}</span>}
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-slate-700">Tahun mobil</span>
                  <input
                    type="number"
                    min="1886"
                    max={new Date().getFullYear() + 1}
                    value={vehicleDraft.year}
                    onChange={(event) => {
                      setVehicleDraft((current) => ({
                        ...current,
                        year: event.target.value === '' ? '' : Number(event.target.value),
                      }));
                      setVehicleErrors({});
                    }}
                    placeholder="Contoh: 2020"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                  />
                  {vehicleErrors.year && <span className="block text-xs text-red-600">{vehicleErrors.year}</span>}
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-slate-700">Transmisi</span>
                  <select
                    value={vehicleDraft.transmission}
                    onChange={(event) => {
                      const value = event.target.value;
                      setVehicleDraft((current) => ({
                        ...current,
                        transmission: value === 'AT' || value === 'MT' || value === 'CVT' ? value : '',
                      }));
                      setVehicleErrors({});
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                  >
                    <option value="">Pilih transmisi</option>
                    <option value="AT">AT (Otomatis)</option>
                    <option value="MT">MT (Manual)</option>
                    <option value="CVT">CVT</option>
                  </select>
                  {vehicleErrors.transmission && <span className="block text-xs text-red-600">{vehicleErrors.transmission}</span>}
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-slate-700">Nomor polisi</span>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={vehicleDraft.plate_number}
                    onChange={(event) => {
                      setVehicleDraft((current) => ({ ...current, plate_number: event.target.value.toUpperCase() }));
                      setVehicleErrors({});
                    }}
                    placeholder="AB 1234 CD"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm uppercase text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                  />
                  {vehicleErrors.plate_number && <span className="block text-xs text-red-600">{vehicleErrors.plate_number}</span>}
                </label>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsVehicleFormOpen(false)}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingVehicle}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {isSavingVehicle ? 'Menyimpan...' : 'Simpan mobil'}
                  </button>
                </div>
              </form>
            )}

            {error ? (
              <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</p>
            ) : !profile ? (
              <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Memuat data kendaraan...</p>
            ) : profile.vehicles.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
                Belum ada mobil terdaftar. Tambahkan mobil agar riwayat servisnya tersimpan di akun ini.
              </div>
            ) : (
              <div className="space-y-3">
                {profile.vehicles.map((vehicle) => (
                  <article key={vehicle.id} className="flex items-center gap-4 rounded-2xl bg-[#1A1D20] p-5 text-white shadow-sm">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                      <CarFront className="h-5 w-5 text-red-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-extrabold">{vehicle.brand_model}</h4>
                      <p className="mt-1 font-mono text-xs text-slate-300">{vehicle.plate_number}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {[vehicle.year, vehicle.transmission].filter(Boolean).join(' · ') || 'Detail tahun/transmisi belum diisi'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startVehicleEdit(vehicle)}
                      aria-label={`Edit ${vehicle.brand_model}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-white transition hover:border-red-400 hover:bg-red-600"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <a
            href="https://wa.me/628123456789"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-red-200 hover:shadow-md"
          >
            <span className="flex items-center gap-3">
              <MessageCircle className="h-5 w-5 text-red-600" />
              <span>
                <span className="block text-sm font-bold text-slate-900">Butuh bantuan akun?</span>
                <span className="mt-1 block text-xs text-slate-500">Hubungi customer service melalui WhatsApp.</span>
              </span>
            </span>
            <span className="text-sm font-bold text-red-600">Bantuan</span>
          </a>

          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white py-3.5 text-xs font-bold text-red-600 shadow-sm transition hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" /> Keluar dari akun
          </button>
        </div>
      </div>
    </CustomerPageShell>
  );
};