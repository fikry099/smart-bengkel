<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Vehicle;
use App\Models\ServiceOrder;

class VehicleController extends Controller
{
    // Search Nopol & Ambil E-Logbook History
    public function searchByPlate($plateNumber)
    {
        $formattedPlate = strtoupper(trim($plateNumber));

        $vehicle = Vehicle::with('customer')
            ->where('plate_number', $formattedPlate)
            ->first();

        $history = ServiceOrder::with('customer')
            ->where(function ($query) use ($formattedPlate, $vehicle) {
                $query->where('plate_number', $formattedPlate);

                if ($vehicle) {
                    $query->orWhere('vehicle_id', $vehicle->id);
                }
            })
            ->orderBy('created_at', 'desc')
            ->take(5)
            ->get();

        if (!$vehicle && $history->isEmpty()) {
            return response()->json([
                'found'   => false,
                'message' => 'Nomor pelat belum terdaftar atau belum memiliki riwayat servis.',
                'vehicle' => null,
                'history' => []
            ], 404);
        }

        $customer = $vehicle?->customer ?? $history->first()?->customer;

        return response()->json([
            'found'   => true,
            'vehicle' => [
                'id'           => $vehicle?->id,
                'plate_number' => $vehicle?->plate_number ?? $formattedPlate,
                'brand_model'  => $vehicle?->brand_model ?? '',
                'year'         => $vehicle?->year,
                'transmission' => $vehicle?->getAttribute('transmission'),
                'customer'     => $customer,
            ],
            'history' => $history
        ]);
    }
}