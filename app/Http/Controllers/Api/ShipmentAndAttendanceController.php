<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Driver;
use App\Models\DriverAttendance;
use App\Models\Shipment;
use App\Models\Warehouse;
use App\Services\GeofenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ShipmentAndAttendanceController extends Controller
{
    public function __construct(private readonly GeofenceService $geofence) {}

    public function track(string $trackingNumber): JsonResponse
    {
        $shipment = Shipment::with(['vehicle', 'driver', 'originWarehouse', 'destinationWarehouse'])
            ->where('tracking_number', strtoupper($trackingNumber))
            ->first();

        if (! $shipment) {
            return response()->json(['message' => 'Nomor resi tidak ditemukan.'], 404);
        }

        $distanceRemaining = null;
        if ($shipment->vehicle && $shipment->destinationWarehouse) {
            $distanceRemaining = $this->geofence->distanceInMeters(
                (float) $shipment->vehicle->current_lat,
                (float) $shipment->vehicle->current_lng,
                (float) $shipment->destinationWarehouse->latitude,
                (float) $shipment->destinationWarehouse->longitude
            );
        }

        return response()->json([
            'shipment' => $shipment,
            'distance_to_destination_meters' => $distanceRemaining,
        ]);
    }

    public function driverSummary(int $driverId): JsonResponse
    {
        $driver = Driver::with('vehicle')->findOrFail($driverId);
        $todayShipments = Shipment::with(['originWarehouse', 'destinationWarehouse'])
            ->where('driver_id', $driver->id)
            ->whereDate('created_at', today())
            ->get();

        $totalRit = $todayShipments->count();
        $arrivedRit = $todayShipments->where('status', 'arrived')->count();
        $inTransitRit = $todayShipments->where('status', 'in_transit')->count();

        return response()->json([
            'driver' => $driver,
            'date' => today()->toDateString(),
            'total_rit' => $totalRit,
            'arrived_rit' => $arrivedRit,
            'in_transit_rit' => $inTransitRit,
            'shipments' => $todayShipments,
        ]);
    }

    public function storeAttendance(Request $request): JsonResponse
    {
        $data = $request->validate([
            'driver_id' => ['required', 'exists:drivers,id'],
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'type' => ['required', 'in:clock_in,clock_out'],
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $warehouse = Warehouse::findOrFail($data['warehouse_id']);
        $eval = $this->geofence->evaluateRadius(
            (float) $data['lat'],
            (float) $data['lng'],
            (float) $warehouse->latitude,
            (float) $warehouse->longitude,
            (int) $warehouse->radius_meters
        );

        $isValid = $eval['is_inside'];
        $status = $isValid ? 'valid' : 'rejected';
        $note = $isValid
            ? "Absen {$data['type']} sah di dalam radius {$warehouse->radius_meters}m ({$warehouse->name})."
            : "Ditolak: jarak {$eval['distance_meters']}m di luar radius {$warehouse->radius_meters}m ({$warehouse->name}).";

        $attendance = DriverAttendance::create([
            'driver_id' => $data['driver_id'],
            'warehouse_id' => $warehouse->id,
            'type' => $data['type'],
            'lat' => $data['lat'],
            'lng' => $data['lng'],
            'distance_meters' => $eval['distance_meters'],
            'status' => $status,
            'note' => $note,
            'recorded_at' => now(),
        ]);

        return response()->json([
            'accepted' => $isValid,
            'attendance' => $attendance->load(['driver', 'warehouse']),
        ], $isValid ? 201 : 422);
    }
}
