<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\ServiceOrder;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class WorkshopReminderDemoSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            $scenarios = [
                [
                    'order_code' => 'DEMO-REMINDER-01',
                    'customer_name' => 'Demo Reminder 210 Hari',
                    'whatsapp_number' => '000000000101',
                    'plate_number' => 'B 9101 RMD',
                    'brand_model' => 'Toyota Avanza 1.3',
                    'days_ago' => 210,
                    'status' => 'COMPLETED',
                    'total_amount' => 475000,
                ],
                [
                    'order_code' => 'DEMO-REMINDER-02',
                    'customer_name' => 'Demo Reminder 190 Hari',
                    'whatsapp_number' => '000000000102',
                    'plate_number' => 'B 9102 RMD',
                    'brand_model' => 'Honda Brio Satya',
                    'days_ago' => 190,
                    'status' => 'COMPLETED',
                    'total_amount' => 350000,
                ],
                [
                    'order_code' => 'DEMO-REMINDER-03',
                    'customer_name' => 'Demo Reminder Terbaru',
                    'whatsapp_number' => '000000000103',
                    'plate_number' => 'B 9103 RMD',
                    'brand_model' => 'Suzuki Ertiga',
                    'days_ago' => 120,
                    'status' => 'COMPLETED',
                    'total_amount' => 520000,
                ],
                [
                    'order_code' => 'DEMO-REMINDER-04',
                    'customer_name' => 'Demo Reminder Dibatalkan',
                    'whatsapp_number' => '000000000104',
                    'plate_number' => 'B 9104 RMD',
                    'brand_model' => 'Daihatsu Xenia',
                    'days_ago' => 260,
                    'status' => 'CANCELLED',
                    'total_amount' => 0,
                ],
            ];

            foreach ($scenarios as $scenario) {
                $customer = Customer::updateOrCreate(
                    ['whatsapp_number' => $scenario['whatsapp_number']],
                    [
                        'name' => $scenario['customer_name'],
                        'address' => 'Alamat contoh untuk data demo reminder.',
                    ]
                );

                $vehicle = Vehicle::updateOrCreate(
                    ['plate_number' => $scenario['plate_number']],
                    [
                        'customer_id' => $customer->id,
                        'brand_model' => $scenario['brand_model'],
                        'year' => 2019,
                        'transmission' => 'AT',
                    ]
                );

                $createdAt = now()
                    ->subDays($scenario['days_ago'])
                    ->startOfDay()
                    ->addHours(10);
                $isCompleted = $scenario['status'] === 'COMPLETED';
                $order = ServiceOrder::updateOrCreate(
                    ['order_code' => $scenario['order_code']],
                    [
                        'vehicle_id' => $vehicle->id,
                        'customer_id' => $customer->id,
                        'plate_number' => $vehicle->plate_number,
                        'customer_address' => $customer->address,
                        'current_mileage_km' => 50000 + ($scenario['days_ago'] * 10),
                        'initial_complaint' => 'Servis berkala (data simulasi).',
                        'additional_notes' => 'Data simulasi fitur reminder; bukan transaksi pelanggan.',
                        'status' => $scenario['status'],
                        'total_amount' => $scenario['total_amount'],
                        'payment_method' => $isCompleted ? 'CASH' : null,
                        'amount_received' => $isCompleted ? $scenario['total_amount'] : null,
                        'change_amount' => 0,
                        'paid_at' => $isCompleted ? $createdAt->copy()->addHours(2) : null,
                    ]
                );

                $order->forceFill([
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ])->saveQuietly();
            }
        });
    }
}
