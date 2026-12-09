<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Shipment;
use App\Models\Vehicle;
use App\Models\Warehouse;
use App\Services\GeofenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FleetController extends Controller
{
    public function __construct(private readonly GeofenceService $geofence) {}

    public function dashboard(): JsonResponse
    {
        $vehicles = Vehicle::with(['driver', 'shipments.destinationWarehouse'])->orderBy('code')->get();
        $warehouses = Warehouse::orderBy('code')->get();

        return response()->json([
            'vehicles' => $vehicles,
            'warehouses' => $warehouses,
        ]);
    }

    public function stepSimulation(Request $request, Vehicle $vehicle): JsonResponse
    {
        $waypoints = $vehicle->route_waypoints ?? [];
        if (empty($waypoints)) {
            return response()->json(['message' => 'Rute waypoint belum tersedia.'], 422);
        }

        if ($request->boolean('reset')) {
            $first = $waypoints[0];
            $vehicle->update([
                'current_lat' => $first['lat'],
                'current_lng' => $first['lng'],
                'route_index' => 0,
                'status' => 'on_trip',
                'last_updated_at' => now(),
            ]);

            Shipment::where('vehicle_id', $vehicle->id)
                ->where('status', '!=', 'pending')
                ->update([
                    'status' => 'in_transit',
                    'current_location_label' => $first['label'] ?? 'Dalam Perjalanan',
                    'arrived_at' => null,
                ]);

            return response()->json(['vehicle' => $vehicle->fresh(['driver', 'shipments'])]);
        }

        $nextIndex = min($vehicle->route_index + 1, count($waypoints) - 1);
        $point = $waypoints[$nextIndex];

        $activeShipment = Shipment::with('destinationWarehouse')
            ->where('vehicle_id', $vehicle->id)
            ->whereIn('status', ['pending', 'in_transit'])
            ->first();

        $arrivedAtWarehouse = false;
        $distanceToDest = null;

        if ($activeShipment && $activeShipment->destinationWarehouse) {
            $dest = $activeShipment->destinationWarehouse;
            $check = $this->geofence->evaluateRadius(
                (float) $point['lat'],
                (float) $point['lng'],
                (float) $dest->latitude,
                (float) $dest->longitude,
                (int) $dest->radius_meters
            );
            $distanceToDest = $check['distance_meters'];
            $arrivedAtWarehouse = $check['is_inside'];
        }

        $vehicleStatus = $arrivedAtWarehouse
            ? 'arrived'
            : ($nextIndex === 0 ? 'idle' : 'on_trip');

        $vehicle->update([
            'current_lat' => $point['lat'],
            'current_lng' => $point['lng'],
            'route_index' => $nextIndex,
            'status' => $vehicleStatus,
            'last_updated_at' => now(),
        ]);

        $label = $point['label'] ?? 'Titik Rute';
        Shipment::where('vehicle_id', $vehicle->id)
            ->whereIn('status', ['pending', 'in_transit'])
            ->update([
                'current_location_label' => $label,
                'status' => $arrivedAtWarehouse ? 'arrived' : 'in_transit',
                'arrived_at' => $arrivedAtWarehouse ? now() : null,
            ]);

        return response()->json([
            'vehicle' => $vehicle->fresh(['driver', 'shipments.destinationWarehouse']),
            'arrived_at_warehouse' => $arrivedAtWarehouse,
            'distance_to_destination_meters' => $distanceToDest,
        ]);
    }
}
