<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\ServiceOrder;
use App\Models\Vehicle;
use App\Support\WhatsAppNumber;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CustomerPortalController extends Controller
{
    public function getProfile(Request $request)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        return response()->json([
            'customer' => $customer->load('vehicles'),
        ]);
    }

    public function updateProfile(Request $request)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'whatsapp_number' => 'required|string|max:32',
            'phone_change_otp' => 'nullable|digits:6',
        ]);

        $normalizedPhone = $this->normalizeAndValidatePhone($validated['whatsapp_number']);
        $currentPhone = WhatsAppNumber::normalize($customer->whatsapp_number);

        if ($normalizedPhone !== $currentPhone) {
            $this->assertPhoneAvailable($normalizedPhone, $customer);

            if ($customer->pending_whatsapp_number !== $normalizedPhone) {
                throw ValidationException::withMessages([
                    'whatsapp_number' => ['Kirim kode OTP ke nomor baru sebelum menyimpan perubahan.'],
                ]);
            }

            $otpExpired = ! $customer->phone_change_otp_expires_at
                || Carbon::parse($customer->phone_change_otp_expires_at)->isPast();
            if ($otpExpired) {
                $customer->update([
                    'pending_whatsapp_number' => null,
                    'phone_change_otp_code' => null,
                    'phone_change_otp_expires_at' => null,
                ]);

                throw ValidationException::withMessages([
                    'phone_change_otp' => ['Kode verifikasi telah kedaluwarsa. Kirim ulang kode OTP.'],
                ]);
            }

            if (
                ! $customer->phone_change_otp_code
                || ! hash_equals((string) $customer->phone_change_otp_code, $validated['phone_change_otp'] ?? '')
            ) {
                throw ValidationException::withMessages([
                    'phone_change_otp' => ['Kode verifikasi tidak sesuai. Periksa kembali kode OTP.'],
                ]);
            }
        }

        $customer->update([
            'name' => trim($validated['name']),
            'whatsapp_number' => $normalizedPhone,
            'pending_whatsapp_number' => null,
            'phone_change_otp_code' => null,
            'phone_change_otp_expires_at' => null,
        ]);

        return response()->json([
            'customer' => $customer->fresh()->load('vehicles'),
        ]);
    }

    public function requestPhoneChangeOtp(Request $request)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $validated = $request->validate([
            'whatsapp_number' => 'required|string|max:32',
        ]);
        $normalizedPhone = $this->normalizeAndValidatePhone($validated['whatsapp_number']);

        if ($normalizedPhone === WhatsAppNumber::normalize($customer->whatsapp_number)) {
            throw ValidationException::withMessages([
                'whatsapp_number' => ['Masukkan nomor WhatsApp yang berbeda dari nomor saat ini.'],
            ]);
        }

        $this->assertPhoneAvailable($normalizedPhone, $customer);
        $fonnteToken = env('FONNTE_TOKEN');

        if (! $fonnteToken && ! config('app.debug')) {
            return response()->json([
                'message' => 'Layanan pengiriman OTP belum tersedia. Silakan hubungi customer service.',
            ], 503);
        }

        $otpCode = (string) random_int(100000, 999999);
        $customer->update([
            'pending_whatsapp_number' => $normalizedPhone,
            'phone_change_otp_code' => $otpCode,
            'phone_change_otp_expires_at' => Carbon::now()->addMinutes(10),
        ]);

        if ($fonnteToken) {
            Http::withHeaders([
                'Authorization' => $fonnteToken,
            ])->post('https://api.fonnte.com/send', [
                'target' => $normalizedPhone,
                'message' => "Kode verifikasi nomor WhatsApp Portal Bekti Auto Solution: *{$otpCode}*. Kode berlaku selama 10 menit. Jangan bagikan kode ini kepada siapa pun.",
                'countryCode' => '62',
            ])->throw();
        }

        return response()->json([
            'message' => 'Kode verifikasi telah dikirim ke nomor WhatsApp baru.',
            'debug_otp' => config('app.debug') ? $otpCode : null,
        ]);
    }

    public function storeVehicle(Request $request)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $customer->vehicles()->create($this->validateVehicleInput($request));

        return response()->json([
            'customer' => $customer->fresh()->load('vehicles'),
        ], 201);
    }

    public function updateVehicle(Request $request, int $vehicleId)
    {
        /** @var Customer $customer */
        $customer = $request->user();
        $vehicle = $customer->vehicles()->findOrFail($vehicleId);

        $vehicle->update($this->validateVehicleInput($request, $vehicle->id));

        return response()->json([
            'customer' => $customer->fresh()->load('vehicles'),
        ]);
    }

    private function validateVehicleInput(Request $request, ?int $ignoreVehicleId = null): array
    {
        $input = $request->all();
        $plateNumber = $input['plate_number'] ?? null;

        if (is_string($plateNumber)) {
            $input['plate_number'] = strtoupper(
                preg_replace('/\s+/', ' ', trim($plateNumber)) ?? ''
            );
        }

        $plateNumberRule = Rule::unique('vehicles', 'plate_number');
        if ($ignoreVehicleId !== null) {
            $plateNumberRule->ignore($ignoreVehicleId);
        }

        return Validator::make($input, [
            'plate_number' => ['required', 'string', 'max:20', $plateNumberRule],
            'brand_model' => ['required', 'string', 'max:255'],
            'year' => ['nullable', 'integer', 'min:1886', 'max:'.(date('Y') + 1)],
            'transmission' => ['nullable', Rule::in(['AT', 'MT', 'CVT'])],
        ])->validate();
    }

    private function normalizeAndValidatePhone(string $phone): string
    {
        $normalizedPhone = WhatsAppNumber::normalize($phone);

        Validator::make(
            ['whatsapp_number' => $normalizedPhone],
            ['whatsapp_number' => ['required', 'regex:/^62\d{8,13}$/']]
        )->validate();

        return $normalizedPhone;
    }

    private function assertPhoneAvailable(string $phone, Customer $customer): void
    {
        $phoneIsInUse = Customer::query()
            ->whereIn('whatsapp_number', WhatsAppNumber::aliases($phone))
            ->where('id', '!=', $customer->id)
            ->exists();

        if ($phoneIsInUse) {
            throw ValidationException::withMessages([
                'whatsapp_number' => ['Nomor WhatsApp sudah digunakan akun lain.'],
            ]);
        }
    }

    // 1. Ambil semua order servis aktif pelanggan
    public function getActiveServices(Request $request)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        if (!$customer) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $activeOrders = $this->ordersForCustomer($customer)
            ->with(['vehicle', 'items'])
            ->whereNotIn('status', ['COMPLETED', 'CANCELLED'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'has_active_service' => $activeOrders->isNotEmpty(),
            'orders' => $activeOrders,
        ]);
    }

    // 2. Ambil Riwayat Servis Pelanggan
    public function getHistory(Request $request)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        if (!$customer) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $history = $this->ordersForCustomer($customer)
            ->with(['vehicle', 'items'])
            ->whereIn('status', ['COMPLETED', 'CANCELLED'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'history' => $history,
        ]);
    }

    private function ordersForCustomer(Customer $customer): Builder
    {
        return ServiceOrder::query()->where(function (Builder $orders) use ($customer) {
            $orders->where('customer_id', $customer->id)
                ->orWhere(function (Builder $unlinkedOrders) use ($customer) {
                    $unlinkedOrders->whereNull('customer_id')
                        ->whereHas('vehicle', function (Builder $vehicles) use ($customer) {
                            $vehicles->where('customer_id', $customer->id);
                        });
                });
        });
    }
}
