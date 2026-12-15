import React, { useState } from 'react';
import { Search, Car, History } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import API from '../../../services/api';
import { showToast } from '../../../utils/swalHelper';

import { StepWizard } from '../../../components/reception/StepWizard';
import { ReceptionItemSelector } from '../../../components/reception/ReceptionItemSelector';
import { SummaryCostCard } from '../../../components/reception/SummaryCostCard';
import { ReceptionActionBar } from '../../../components/reception/ReceptionActionBar';
import { TransmissionSelect } from '../../../components/reception/TransmissionSelect';

type ReceptionField =
  | 'plateNumber'
  | 'customerName'
  | 'whatsappNumber'
  | 'vehicleBrandModel'
  | 'vehicleYear'
  | 'transmission'
  | 'initialComplaint';

export const ReceptionPage: React.FC = () => {
  const navigate = useNavigate();
  const [plateNumber, setPlateNumber] = useState('');
  const [customerCode, setCustomerCode] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [vehicleBrandModel, setVehicleBrandModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [transmission, setTransmission] = useState('');
  const [currentMileageKm, setCurrentMileageKm] = useState('');
  const [initialComplaint, setInitialComplaint] = useState('');
  const [initialItems, setInitialItems] = useState<any[]>([]);

  const todayStr = new Date().toISOString().split('T')[0];
  const [checkInDate, setCheckInDate] = useState(todayStr);

  const [queueType, setQueueType] = useState<'onsite' | 'drop_off'>('onsite');
  const [searching, setSearching] = useState(false);
  const [isMemberFound, setIsMemberFound] = useState(false);
  const [hasServiceHistory, setHasServiceHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [touchedFields, setTouchedFields] = useState<Partial<Record<ReceptionField, boolean>>>({});
  const [serverErrors, setServerErrors] = useState<Partial<Record<ReceptionField, string>>>({});

  const isStep1Complete = plateNumber.trim().length >= 3;
  const parsedVehicleYear = Number(vehicleYear);
  const isVehicleYearValid =
    vehicleYear !== '' &&
    Number.isInteger(parsedVehicleYear) &&
    parsedVehicleYear >= 1886 &&
    parsedVehicleYear <= new Date().getFullYear() + 1;
  const whatsappDigits = whatsappNumber.replace(/\D/g, '');
  const isWhatsappNumberValid = whatsappDigits.length >= 9 && whatsappDigits.length <= 15;
  const validationErrors: Record<ReceptionField, string> = {
    plateNumber: !plateNumber.trim()
      ? 'Nomor pelat wajib diisi.'
      : plateNumber.trim().length < 3
        ? 'Nomor pelat minimal 3 karakter.'
        : '',
    customerName: customerName.trim() ? '' : 'Nama pelanggan wajib diisi.',
    whatsappNumber: !whatsappNumber.trim()
      ? 'Nomor WhatsApp wajib diisi.'
      : isWhatsappNumberValid
        ? ''
        : 'Masukkan nomor WhatsApp dengan 9–15 digit.',
    vehicleBrandModel: vehicleBrandModel.trim() ? '' : 'Merek atau model mobil wajib diisi.',
    vehicleYear: !vehicleYear
      ? 'Tahun mobil wajib diisi.'
      : isVehicleYearValid
        ? ''
        : `Masukkan tahun antara 1886 dan ${new Date().getFullYear() + 1}.`,
    transmission: ['AT', 'MT', 'CVT'].includes(transmission) ? '' : 'Pilih transmisi yang tersedia.',
    initialComplaint: initialComplaint.trim() ? '' : 'Keluhan utama wajib diisi.',
  };
  const isStep2Complete =
    isStep1Complete &&
    customerName.trim() !== '' &&
    isWhatsappNumberValid &&
    vehicleBrandModel.trim() !== '' &&
    isVehicleYearValid &&
    ['AT', 'MT', 'CVT'].includes(transmission) &&
    initialComplaint.trim() !== '';

  const getFieldError = (field: ReceptionField): string => {
    if (!hasAttemptedSubmit && !touchedFields[field]) return '';
    return validationErrors[field] || serverErrors[field] || '';
  };

  const markFieldTouched = (field: ReceptionField) => {
    setTouchedFields((current) => ({ ...current, [field]: true }));
  };

  const clearServerError = (field: ReceptionField) => {
    setServerErrors((current) => ({ ...current, [field]: undefined }));
  };

  const renderFieldError = (field: ReceptionField, message: string) =>
    message ? (
      <p id={`${field}-error`} aria-live="polite" className="mt-1 text-[11px] font-semibold text-red-600">
        {message}
      </p>
    ) : null;

  const handleSearchPlate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const formattedPlate = plateNumber.trim().toUpperCase();
    if (!formattedPlate) return;

    setSearching(true);
    try {
      const response = await API.get(`/vehicles/search/${encodeURIComponent(formattedPlate)}`);
      const data = response.data;

      if (data && data.found && data.vehicle) {
        const serviceHistory = Array.isArray(data.history) ? data.history : [];
        setIsMemberFound(true);
        setHasServiceHistory(serviceHistory.length > 0);
        setVehicleBrandModel(data.vehicle.brand_model || '');
        setVehicleYear(data.vehicle.year?.toString() || '');
        setTransmission(data.vehicle.transmission || '');
        setCustomerCode(data.vehicle.customer?.customer_code || '');
        setCustomerName(data.vehicle.customer?.name || '');
        setWhatsappNumber(data.vehicle.customer?.whatsapp_number || '');
        setCustomerAddress(data.vehicle.customer?.address || '');
        showToast(
          serviceHistory.length > 0 ? 'success' : 'warning',
          serviceHistory.length > 0 ? 'Kendaraan Ditemukan!' : 'Riwayat Belum Ada',
          serviceHistory.length > 0
            ? 'Data pelanggan dimuat. Riwayat servis tersedia untuk dilihat.'
            : 'Data pelanggan dimuat, tetapi belum ada riwayat servis di bengkel ini.'
        );
      } else {
        setIsMemberFound(false);
        setHasServiceHistory(false);
        setCustomerCode('');
        showToast('warning', 'Pelat Tidak Ditemukan', 'Nomor pelat belum terdaftar atau belum pernah memiliki riwayat servis di bengkel ini.');
      }
    } catch (err: any) {
      setIsMemberFound(false);
      setHasServiceHistory(false);
      if (err.response?.status === 404) {
        showToast('warning', 'Pelat Tidak Ditemukan', 'Nomor pelat belum terdaftar atau belum pernah memiliki riwayat servis di bengkel ini.');
      } else {
        showToast(
          'error',
          'Gagal Memeriksa Pelat',
          err.response?.data?.message || 'Terjadi kesalahan saat mencari data kendaraan.'
        );
      }
    } finally {
      setSearching(false);
    }
  };

  const handleResetForm = () => {
    setPlateNumber('');
    setCustomerCode('');
    setCustomerName('');
    setWhatsappNumber('');
    setCustomerAddress('');
    setVehicleBrandModel('');
    setVehicleYear('');
    setTransmission('');
    setCurrentMileageKm('');
    setInitialComplaint('');
    setCheckInDate(todayStr);
    setInitialItems([]);
    setIsMemberFound(false);
    setHasServiceHistory(false);
    setHasAttemptedSubmit(false);
    setTouchedFields({});
    setServerErrors({});
    showToast('info', 'Direset', 'Form penerimaan telah dikosongkan.');
  };

  const handleSubmitWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasAttemptedSubmit(true);
    setTouchedFields({
      plateNumber: true,
      customerName: true,
      whatsappNumber: true,
      vehicleBrandModel: true,
      vehicleYear: true,
      transmission: true,
      initialComplaint: true,
    });

    const firstInvalidField = (Object.keys(validationErrors) as ReceptionField[])
      .find((field) => validationErrors[field]);
    if (firstInvalidField) {
      const fieldElement = document.getElementById(firstInvalidField);
      fieldElement?.focus();
      fieldElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setSubmitting(true);

    try {
      const calculatedTotal = initialItems.reduce((acc, item) => {
        const itemPrice = parseFloat(item.price) || 0;
        const itemQty = parseInt(item.quantity) || 1;
        return acc + itemPrice * itemQty;
      }, 0);

      const payload = {
        plate_number: plateNumber.toUpperCase(),
        vehicle_year: Number(vehicleYear),
        transmission,
        customer_name: customerName,
        whatsapp_number: whatsappNumber,
        customer_address: customerAddress, // Sertakan alamat dalam payload
        vehicle_brand_model: vehicleBrandModel,
        current_mileage_km: currentMileageKm ? parseInt(currentMileageKm.replace(/\./g, ''), 10) : null,
        initial_complaint: initialComplaint,
        check_in_date: checkInDate,
        queue_type: queueType,
        initial_items: initialItems,
        total_amount: calculatedTotal,
        estimated_cost: calculatedTotal,
      };

      const response = await API.post('/reception/check-in', payload);
      const orderCode = response.data.order_code || 'BAS-20261031-R9UH';
      const savedCustomerCode = response.data.order?.customer?.customer_code;

      showToast(
        'success',
        'Work Order Disimpan!',
        `ID Pelanggan: ${savedCustomerCode || 'otomatis'} · Kode WO: ${orderCode}`
      );

      setTimeout(() => {
        window.location.href = '/auth-admin/workshop';
      }, 1500);
    } catch (err: any) {
      const responseErrors = err.response?.data?.errors || {};
      const fieldNames: Record<string, ReceptionField> = {
        plate_number: 'plateNumber',
        customer_name: 'customerName',
        whatsapp_number: 'whatsappNumber',
        vehicle_brand_model: 'vehicleBrandModel',
        vehicle_year: 'vehicleYear',
        transmission: 'transmission',
        initial_complaint: 'initialComplaint',
      };
      const mappedErrors: Partial<Record<ReceptionField, string>> = {};
      Object.entries(responseErrors).forEach(([name, messages]) => {
        const field = fieldNames[name];
        if (field && Array.isArray(messages) && messages.length > 0) {
          mappedErrors[field] = String(messages[0]);
        }
      });
      setServerErrors(mappedErrors);
      const firstServerError = (Object.keys(mappedErrors) as ReceptionField[])[0];
      if (firstServerError) {
        document.getElementById(firstServerError)?.focus();
      }
      const validationMessages = Object.values(responseErrors).flat().map(String);
      showToast(
        'error',
        'Gagal Menyimpan',
        validationMessages.join(' ') || err.response?.data?.message || 'Terjadi kesalahan sistem.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fieldErrors: Record<ReceptionField, string> = {
    plateNumber: getFieldError('plateNumber'),
    customerName: getFieldError('customerName'),
    whatsappNumber: getFieldError('whatsappNumber'),
    vehicleBrandModel: getFieldError('vehicleBrandModel'),
    vehicleYear: getFieldError('vehicleYear'),
    transmission: getFieldError('transmission'),
    initialComplaint: getFieldError('initialComplaint'),
  };
  const fieldBorderClass = (error: string) =>
    error ? 'border-red-500 bg-red-50' : 'border-slate-300';

  return (
    <div className="space-y-6 w-full">
      {/* Top Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Penerimaan Kendaraan (Check-in)</h1>
        <p className="text-xs text-slate-600">
          Registrasi kedatangan pelanggan, pencatatan keluhan, dan estimasi barang/jasa awal.
        </p>
      </div>

      {/* Grid Layout Utama */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* KANVAS KIRI: FORM REGISTRASI UNIFIED (8 Kolom) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Data Utama Pelanggan & Kendaraan */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs space-y-5">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Car className="w-4 h-4 text-red-600" />
                <span>Identitas Kendaraan & Pelanggan</span>
              </h2>
              {isMemberFound && (
                <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Member Terdaftar
                </span>
              )}
            </div>

            {/* Input Pelat & Quick Search */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="plateNumber"
                    type="text"
                    value={plateNumber}
                    onChange={(e) => {
                      setPlateNumber(e.target.value.toUpperCase());
                      clearServerError('plateNumber');
                      if (isMemberFound) {
                        setCustomerCode('');
                        setCustomerName('');
                        setWhatsappNumber('');
                        setCustomerAddress('');
                        setVehicleBrandModel('');
                        setVehicleYear('');
                        setTransmission('');
                      }
                      setIsMemberFound(false);
                      setHasServiceHistory(false);
                    }}
                    onBlur={() => markFieldTouched('plateNumber')}
                    aria-invalid={Boolean(fieldErrors.plateNumber)}
                    aria-describedby={fieldErrors.plateNumber ? 'plateNumber-error' : undefined}
                    placeholder="Masukkan Pelat Nomor (Misal: AB 1234 BK)..."
                    className={`w-full bg-[#F4F5F3] border ${fieldBorderClass(fieldErrors.plateNumber)} rounded-xl py-2.5 pl-10 pr-4 text-xs font-bold text-slate-900 focus:outline-hidden focus:border-red-600 focus:bg-white uppercase transition`}
                  />
                </div>
                {renderFieldError('plateNumber', fieldErrors.plateNumber)}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSearchPlate}
                  disabled={searching || !plateNumber.trim()}
                  className="flex-1 sm:flex-none bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {searching ? 'Cek...' : 'Cek Pelat'}
                </button>
                {hasServiceHistory && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/auth-admin/history?search=${encodeURIComponent(plateNumber.trim())}`)
                    }
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-red-600 bg-red-600 px-4 py-2.5 text-[11px] font-bold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 cursor-pointer"
                  >
                    <History className="w-4 h-4" />
                    Lihat Riwayat Workshop
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4 pt-1">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">Data pelanggan</h3>
                <div
                  aria-live="polite"
                  className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] ${
                    customerCode
                      ? 'border-red-100 bg-red-50 text-red-700'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  <span className="font-semibold">ID Pelanggan</span>
                  <span className="font-extrabold">{customerCode || 'Dibuat otomatis saat disimpan'}</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Pelanggan *</label>
                  <input
                    id="customerName"
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      clearServerError('customerName');
                    }}
                    onBlur={() => markFieldTouched('customerName')}
                    aria-invalid={Boolean(fieldErrors.customerName)}
                    aria-describedby={fieldErrors.customerName ? 'customerName-error' : undefined}
                    placeholder="Nama pemilik"
                    className={`w-full bg-[#F4F5F3] border ${fieldBorderClass(fieldErrors.customerName)} rounded-xl py-2.5 px-3 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-red-600 focus:bg-white transition`}
                  />
                  {renderFieldError('customerName', fieldErrors.customerName)}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Nomor WhatsApp *</label>
                  <input
                    id="whatsappNumber"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={whatsappNumber}
                    onChange={(e) => {
                      setWhatsappNumber(e.target.value);
                      clearServerError('whatsappNumber');
                    }}
                    onBlur={() => markFieldTouched('whatsappNumber')}
                    aria-invalid={Boolean(fieldErrors.whatsappNumber)}
                    aria-describedby={fieldErrors.whatsappNumber ? 'whatsappNumber-error' : undefined}
                    placeholder="0812••••••••"
                    className={`w-full bg-[#F4F5F3] border ${fieldBorderClass(fieldErrors.whatsappNumber)} rounded-xl py-2.5 px-3 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-red-600 focus:bg-white transition`}
                  />
                  {renderFieldError('whatsappNumber', fieldErrors.whatsappNumber)}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Alamat Pelanggan</label>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Jl. Merdeka No. 45, Sewon, Bantul..."
                    className="w-full bg-[#F4F5F3] border border-slate-300 rounded-xl py-2.5 px-3 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-red-600 focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">Data kendaraan</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Merek / Model Mobil *</label>
                  <input
                    id="vehicleBrandModel"
                    type="text"
                    value={vehicleBrandModel}
                    onChange={(e) => {
                      setVehicleBrandModel(e.target.value);
                      clearServerError('vehicleBrandModel');
                    }}
                    onBlur={() => markFieldTouched('vehicleBrandModel')}
                    aria-invalid={Boolean(fieldErrors.vehicleBrandModel)}
                    aria-describedby={fieldErrors.vehicleBrandModel ? 'vehicleBrandModel-error' : undefined}
                    placeholder="Contoh: Nissan Grand Livina"
                    className={`w-full bg-[#F4F5F3] border ${fieldBorderClass(fieldErrors.vehicleBrandModel)} rounded-xl py-2.5 px-3 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-red-600 focus:bg-white transition`}
                  />
                  {renderFieldError('vehicleBrandModel', fieldErrors.vehicleBrandModel)}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tahun Mobil *</label>
                  <input
                    id="vehicleYear"
                    type="number"
                    min="1886"
                    max={new Date().getFullYear() + 1}
                    value={vehicleYear}
                    onChange={(e) => {
                      setVehicleYear(e.target.value);
                      clearServerError('vehicleYear');
                    }}
                    onBlur={() => markFieldTouched('vehicleYear')}
                    aria-invalid={Boolean(fieldErrors.vehicleYear)}
                    aria-describedby={fieldErrors.vehicleYear ? 'vehicleYear-error' : undefined}
                    placeholder="Contoh: 2020"
                    className={`w-full bg-[#F4F5F3] border ${fieldBorderClass(fieldErrors.vehicleYear)} rounded-xl py-2.5 px-3 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-red-600 focus:bg-white transition`}
                  />
                  {renderFieldError('vehicleYear', fieldErrors.vehicleYear)}
                </div>

                <div>
                  <label id="transmission-label" className="mb-1 block text-[11px] font-bold text-slate-700">
                    Transmisi *
                  </label>
                  <TransmissionSelect
                    value={transmission}
                    hasError={Boolean(fieldErrors.transmission)}
                    describedBy={fieldErrors.transmission ? 'transmission-error' : undefined}
                    onChange={(value) => {
                      setTransmission(value);
                      clearServerError('transmission');
                    }}
                    onBlur={() => markFieldTouched('transmission')}
                  />
                  {renderFieldError('transmission', fieldErrors.transmission)}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Kilometer (KM)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={currentMileageKm}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, '');
                      setCurrentMileageKm(digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
                    }}
                    placeholder="128450"
                    className="w-full bg-[#F4F5F3] border border-slate-300 rounded-xl py-2.5 px-3 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-red-600 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Kedatangan</label>
                  <input
                    type="date"
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                    className="w-full bg-[#F4F5F3] border border-slate-300 rounded-xl py-2.5 px-3 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-red-600 focus:bg-white transition"
                  />
                </div>
              </div>
            </div>

            {/* Textarea Keluhan Utama */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Keluhan Utama *</label>
              <textarea
                id="initialComplaint"
                value={initialComplaint}
                onChange={(e) => {
                  setInitialComplaint(e.target.value);
                  clearServerError('initialComplaint');
                }}
                onBlur={() => markFieldTouched('initialComplaint')}
                aria-invalid={Boolean(fieldErrors.initialComplaint)}
                aria-describedby={fieldErrors.initialComplaint ? 'initialComplaint-error' : undefined}
                placeholder="Tuliskan gejala / keluhan utama yang disampaikan pelanggan..."
                rows={3}
                className={`w-full bg-[#F4F5F3] border ${fieldBorderClass(fieldErrors.initialComplaint)} rounded-xl p-3 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-red-600 focus:bg-white resize-none transition`}
              />
              {renderFieldError('initialComplaint', fieldErrors.initialComplaint)}
            </div>
          </div>

          {/* Card 2: Permintaan Sparepart & Jasa */}
          <ReceptionItemSelector selectedItems={initialItems} setSelectedItems={setInitialItems} />
        </div>

        {/* KANVAS KANAN: PANEL STICKY (4 Kolom) */}
        <div className="lg:col-span-4 space-y-4 sticky top-6 h-fit self-start z-10">
          {/* 1. Step Wizard */}
          <StepWizard isStep1Complete={isStep1Complete} isStep2Complete={isStep2Complete} />

          {/* 2. Status Penanganan Kendaraan */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-slate-800">Status Penanganan Kendaraan</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setQueueType('onsite')}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs transition border cursor-pointer ${
                  queueType === 'onsite'
                    ? 'bg-red-600 text-white border-red-600 shadow-xs'
                    : 'bg-[#F4F5F3] text-slate-600 border-slate-200 hover:bg-slate-200'
                }`}
              >
                Ditunggu
              </button>
              <button
                type="button"
                onClick={() => setQueueType('drop_off')}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs transition border cursor-pointer ${
                  queueType === 'drop_off'
                    ? 'bg-red-600 text-white border-red-600 shadow-xs'
                    : 'bg-[#F4F5F3] text-slate-600 border-slate-200 hover:bg-slate-200'
                }`}
              >
                Ditinggal
              </button>
            </div>
          </div>

          {/* 3. Card Summary Biaya Awal */}
          <SummaryCostCard selectedItems={initialItems} />

          <ReceptionActionBar
            onReset={handleResetForm}
            onSubmit={handleSubmitWorkOrder}
            submitting={submitting}
          />
        </div>
      </div>
    </div>
  );
};