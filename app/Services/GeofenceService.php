<?php

namespace App\Services;

class GeofenceService
{
    private const EARTH_RADIUS_METERS = 6371000;

    public function distanceInMeters(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * (sin($dLng / 2) ** 2);

        $c = 2 * atan2(sqrt($a), sqrt(max(0, 1 - $a)));

        return round(self::EARTH_RADIUS_METERS * $c, 2);
    }

    public function evaluateRadius(
        float $currentLat,
        float $currentLng,
        float $targetLat,
        float $targetLng,
        int $radiusMeters
    ): array {
        $distance = $this->distanceInMeters($currentLat, $currentLng, $targetLat, $targetLng);

        return [
            'distance_meters' => $distance,
            'radius_meters' => $radiusMeters,
            'is_inside' => $distance <= $radiusMeters,
        ];
    }
}
