<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\WhatsAppNumber;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;

class CustomerAuthController extends Controller
{
    // 1. Request OTP WhatsApp & Kirim Otomatis via Fonnte
    public function requestOtp(Request $request)
    {
        $request->validate([
            'whatsapp_number' => 'required|string',
        ]);

        $phone = WhatsAppNumber::normalize($request->whatsapp_number);
        $customer = WhatsAppNumber::findCustomer($phone);

        if (! $customer) {
            return response()->json([
                'message' => 'Nomor WhatsApp belum terdaftar di bengkel. Silakan lakukan check-in terlebih dahulu.',
            ], 422);
        }

        $otpCode = random_int(100000, 999999);
        $fonnteToken = config('services.fonnte.token');
        if (! $fonnteToken) {
            return response()->json([
                'message' => 'Layanan pengiriman OTP belum tersedia. Silakan hubungi customer service.',
            ], 503);
        }

        $message = "Halo! Kode verifikasi (OTP) Anda untuk masuk ke Portal Bengkel Bekti Auto Solution adalah: *{$otpCode}*.\n\nKode ini berlaku selama 10 menit. Mohon tidak membagikan kode ini kepada siapa pun demi keamanan data kendaraan Anda.";

        try {
            $gatewayResponse = Http::connectTimeout(5)
                ->timeout(15)
                ->withHeaders([
                    'Authorization' => $fonnteToken,
                ])
                ->post('https://api.fonnte.com/send', [
                    'target' => $phone,
                    'message' => $message,
                    'countryCode' => '62',
                ]);
        } catch (ConnectionException) {
            return response()->json([
                'message' => 'WhatsApp belum dapat dihubungi. Silakan coba kirim ulang beberapa saat lagi.',
            ], 502);
        }

        if ($gatewayResponse->failed() || $gatewayResponse->json('status') === false) {
            return response()->json([
                'message' => 'Kode OTP gagal dikirim ke WhatsApp. Silakan coba kirim ulang.',
            ], 502);
        }

        $customer->update([
            'otp_code' => $otpCode,
            'otp_expires_at' => Carbon::now()->addMinutes(10),
        ]);

        return response()->json([
            'message' => 'Kode OTP berhasil dikirim via WhatsApp.',
            'phone' => $phone,
        ]);
    }

    // 2. Verifikasi OTP & Terbitkan Token Sanctum
    public function verifyOtp(Request $request)
    {
        $request->validate([
            'whatsapp_number' => 'required|string',
            'otp_code' => 'required|string|size:6',
        ]);

        $phone = WhatsAppNumber::normalize($request->whatsapp_number);

        $customer = WhatsAppNumber::findCustomer($phone);

        if (!$customer || $customer->otp_code !== $request->otp_code) {
            return response()->json(['message' => 'Kode OTP salah atau tidak ditemukan.'], 422);
        }

        if (Carbon::now()->isAfter($customer->otp_expires_at)) {
            return response()->json(['message' => 'Kode OTP telah kadaluarsa. Silakan minta kode baru.'], 422);
        }

        // Clear OTP & Generate Sanctum Token
        $customer->update(['otp_code' => null, 'otp_expires_at' => null]);
        $token = $customer->createToken('customer_pwa_token')->plainTextToken;

        return response()->json([
            'message' => 'Verifikasi berhasil.',
            'token' => $token,
            'customer' => $customer,
        ]);
    }
}
