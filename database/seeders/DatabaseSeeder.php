<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        // 1. Akun Admin & Sopir
        $adminUser = User::updateOrCreate(
            ['email' => 'admin@atlasmini.test'],
            [
                'name' => 'Admin Operasional Atlas',
                'password' => Hash::make('password123'),
                'email_verified_at' => $now,
            ]
        );

        $driverUsers = [
            'budi.sopir@atlasmini.test' => 'Budi Santoso',
            'rizky.sopir@atlasmini.test' => 'Rizky Pratama',
            'andi.sopir@atlasmini.test' => 'Andi Wijaya',
        ];

        $userIds = [];
        foreach ($driverUsers as $email => $name) {
            $user = User::updateOrCreate(
                ['email' => $email],
                [
                    'name' => $name,
                    'password' => Hash::make('password123'),
                    'email_verified_at' => $now,
                ]
            );
            $userIds[$email] = $user->id;
        }

        // 2. Data Gudang (Titik Geofence)
        $warehouses = [
            [
                'name' => 'Gudang Hub Cikupa',
                'code' => 'WH-CKP',
                'address' => 'Jl. Raya Serang KM 16, Cikupa, Kab. Tangerang',
                'latitude' => -6.2248100,
                'longitude' => 106.5194200,
                'radius_meters' => 150,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Gudang Distribusi BSD',
                'code' => 'WH-BSD',
                'address' => 'Jl. BSD Grand Boulevard, Lengkong Kulon, Pagedangan, Tangerang',
                'latitude' => -6.3017400,
                'longitude' => 106.6538200,
                'radius_meters' => 150,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Gudang Transit Cipulir',
                'code' => 'WH-CPL',
                'address' => 'Jl. Ciledug Raya No. 45, Cipulir, Kebayoran Lama, Jakarta Selatan',
                'latitude' => -6.2389200,
                'longitude' => 106.7743100,
                'radius_meters' => 150,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        DB::table('warehouses')->upsert($warehouses, ['code'], [
            'name',
            'address',
            'latitude',
            'longitude',
            'radius_meters',
            'updated_at',
        ]);

        $whIds = DB::table('warehouses')->pluck('id', 'code');

        // 3. Data Armada + Rute Waypoints untuk Simulasi Gerak di Peta
        $routeCikupaToBsd = [
            ['lat' => -6.2248100, 'lng' => 106.5194200, 'label' => 'Gudang Hub Cikupa'],
            ['lat' => -6.2365000, 'lng' => 106.5482000, 'label' => 'Bitung / Tol Jakarta-Merak'],
            ['lat' => -6.2568000, 'lng' => 106.5914000, 'label' => 'Karawaci / Kelapa Dua'],
            ['lat' => -6.2821000, 'lng' => 106.6255000, 'label' => 'Gading Serpong'],
            ['lat' => -6.3017400, 'lng' => 106.6538200, 'label' => 'Gudang Distribusi BSD (Radius 150m)'],
        ];

        $routeBsdToCipulir = [
            ['lat' => -6.3017400, 'lng' => 106.6538200, 'label' => 'Gudang Distribusi BSD'],
            ['lat' => -6.2834000, 'lng' => 106.6889000, 'label' => 'Pondok Aren / Bintaro'],
            ['lat' => -6.2612000, 'lng' => 106.7315000, 'label' => 'Pesanggrahan'],
            ['lat' => -6.2389200, 'lng' => 106.7743100, 'label' => 'Gudang Transit Cipulir (Radius 150m)'],
        ];

        $vehicles = [
            [
                'plate_number' => 'B 9104 KXA',
                'code' => 'TRK-01',
                'type' => 'Engkel Box',
                'status' => 'on_trip',
                'current_lat' => $routeCikupaToBsd[1]['lat'],
                'current_lng' => $routeCikupaToBsd[1]['lng'],
                'route_waypoints' => json_encode($routeCikupaToBsd),
                'route_index' => 1,
                'last_updated_at' => $now,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'plate_number' => 'B 9482 TBN',
                'code' => 'TRK-02',
                'type' => 'Blind Van',
                'status' => 'on_trip',
                'current_lat' => $routeBsdToCipulir[1]['lat'],
                'current_lng' => $routeBsdToCipulir[1]['lng'],
                'route_waypoints' => json_encode($routeBsdToCipulir),
                'route_index' => 1,
                'last_updated_at' => $now,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'plate_number' => 'B 9771 JKT',
                'code' => 'TRK-03',
                'type' => 'Fuso',
                'status' => 'idle',
                'current_lat' => -6.2248100,
                'current_lng' => 106.5194200,
                'route_waypoints' => json_encode($routeCikupaToBsd),
                'route_index' => 0,
                'last_updated_at' => $now,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        DB::table('vehicles')->upsert($vehicles, ['plate_number'], [
            'code',
            'type',
            'status',
            'current_lat',
            'current_lng',
            'route_waypoints',
            'route_index',
            'last_updated_at',
            'updated_at',
        ]);

        $vehicleIds = DB::table('vehicles')->pluck('id', 'code');

        // 4. Data Sopir
        $drivers = [
            [
                'user_id' => $userIds['budi.sopir@atlasmini.test'],
                'vehicle_id' => $vehicleIds['TRK-01'],
                'name' => 'Budi Santoso',
                'phone' => '081280001101',
                'license_number' => 'SIM-B1-82061301',
                'is_on_duty' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'user_id' => $userIds['rizky.sopir@atlasmini.test'],
                'vehicle_id' => $vehicleIds['TRK-02'],
                'name' => 'Rizky Pratama',
                'phone' => '081280001102',
                'license_number' => 'SIM-B1-88042102',
                'is_on_duty' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'user_id' => $userIds['andi.sopir@atlasmini.test'],
                'vehicle_id' => $vehicleIds['TRK-03'],
                'name' => 'Andi Wijaya',
                'phone' => '081280001103',
                'license_number' => 'SIM-B2-90110503',
                'is_on_duty' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        DB::table('drivers')->upsert($drivers, ['license_number'], [
            'user_id',
            'vehicle_id',
            'name',
            'phone',
            'is_on_duty',
            'updated_at',
        ]);

        $driverIds = DB::table('drivers')->pluck('id', 'license_number');

        // 5. Data Resi / Order Pengiriman
        $shipments = [
            [
                'tracking_number' => 'ATL-2026001',
                'vehicle_id' => $vehicleIds['TRK-01'],
                'driver_id' => $driverIds['SIM-B1-82061301'],
                'origin_warehouse_id' => $whIds['WH-CKP'],
                'destination_warehouse_id' => $whIds['WH-BSD'],
                'customer_name' => 'PT Sinar Maju Sentosa',
                'customer_phone' => '08119988001',
                'item_summary' => '18 Roll Flexible Ducting & 40 Klem Stainless',
                'invoice_amount' => 4850000,
                'payment_status' => 'paid',
                'status' => 'in_transit',
                'current_location_label' => 'Bitung / Tol Jakarta-Merak',
                'estimated_arrival' => $now->copy()->addMinutes(45),
                'arrived_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'tracking_number' => 'ATL-2026002',
                'vehicle_id' => $vehicleIds['TRK-01'],
                'driver_id' => $driverIds['SIM-B1-82061301'],
                'origin_warehouse_id' => $whIds['WH-CKP'],
                'destination_warehouse_id' => $whIds['WH-BSD'],
                'customer_name' => 'CV Karya Mandiri Teknik',
                'customer_phone' => '08119988002',
                'item_summary' => '12 Unit Ceiling Exhaust Fan & Sok Topi',
                'invoice_amount' => 3200000,
                'payment_status' => 'unpaid',
                'status' => 'in_transit',
                'current_location_label' => 'Bitung / Tol Jakarta-Merak',
                'estimated_arrival' => $now->copy()->addMinutes(45),
                'arrived_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'tracking_number' => 'ATL-2026003',
                'vehicle_id' => $vehicleIds['TRK-02'],
                'driver_id' => $driverIds['SIM-B1-88042102'],
                'origin_warehouse_id' => $whIds['WH-BSD'],
                'destination_warehouse_id' => $whIds['WH-CPL'],
                'customer_name' => 'Toko Bangunan Harapan Jaya',
                'customer_phone' => '08119988003',
                'item_summary' => '25 Paket Material & Fittings',
                'invoice_amount' => 6150000,
                'payment_status' => 'paid',
                'status' => 'in_transit',
                'current_location_label' => 'Pondok Aren / Bintaro',
                'estimated_arrival' => $now->copy()->addMinutes(35),
                'arrived_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'tracking_number' => 'ATL-2026004',
                'vehicle_id' => $vehicleIds['TRK-03'],
                'driver_id' => $driverIds['SIM-B2-90110503'],
                'origin_warehouse_id' => $whIds['WH-CKP'],
                'destination_warehouse_id' => $whIds['WH-BSD'],
                'customer_name' => 'UD Berkah Sejahtera',
                'customer_phone' => '08119988004',
                'item_summary' => '10 Unit Kipas Industri & Ducting Set',
                'invoice_amount' => 5400000,
                'payment_status' => 'paid',
                'status' => 'pending',
                'current_location_label' => 'Gudang Hub Cikupa',
                'estimated_arrival' => $now->copy()->addHours(2),
                'arrived_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        DB::table('shipments')->upsert($shipments, ['tracking_number'], [
            'vehicle_id',
            'driver_id',
            'origin_warehouse_id',
            'destination_warehouse_id',
            'customer_name',
            'customer_phone',
            'item_summary',
            'invoice_amount',
            'payment_status',
            'status',
            'current_location_label',
            'estimated_arrival',
            'arrived_at',
            'updated_at',
        ]);

        // 6. Contoh Riwayat Absensi Geofence (Valid vs Ditolak di luar radius)
        if (DB::table('driver_attendances')->count() === 0) {
            DB::table('driver_attendances')->insert([
                [
                    'driver_id' => $driverIds['SIM-B1-82061301'],
                    'warehouse_id' => $whIds['WH-CKP'],
                    'type' => 'clock_in',
                    'lat' => -6.2248500,
                    'lng' => 106.5194500,
                    'distance_meters' => 5.60,
                    'status' => 'valid',
                    'note' => 'Absen masuk di area Gudang Hub Cikupa',
                    'recorded_at' => $now->copy()->subHours(2),
                    'created_at' => $now->copy()->subHours(2),
                    'updated_at' => $now->copy()->subHours(2),
                ],
                [
                    'driver_id' => $driverIds['SIM-B1-88042102'],
                    'warehouse_id' => $whIds['WH-BSD'],
                    'type' => 'clock_in',
                    'lat' => -6.2834000,
                    'lng' => 106.6889000,
                    'distance_meters' => 4402.15,
                    'status' => 'rejected',
                    'note' => 'Ditolak: berada 4.4 km di luar radius 150m Gudang Distribusi BSD',
                    'recorded_at' => $now->copy()->subHour(),
                    'created_at' => $now->copy()->subHour(),
                    'updated_at' => $now->copy()->subHour(),
                ],
            ]);
        }

        // Referensi ID admin untuk memastikan seeder terhubung ke akun operasional
        $this->command->info("Seeder ATLAS MINI selesai (Admin ID: {$adminUser->id}).");
    }
}
