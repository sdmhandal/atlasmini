<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Vehicle extends Model
{
    protected $fillable = [
        'plate_number',
        'code',
        'type',
        'status',
        'current_lat',
        'current_lng',
        'route_waypoints',
        'route_index',
        'last_updated_at',
    ];

    protected $casts = [
        'current_lat' => 'float',
        'current_lng' => 'float',
        'route_waypoints' => 'array',
        'route_index' => 'integer',
        'last_updated_at' => 'datetime',
    ];

    public function driver(): HasOne
    {
        return $this->hasOne(Driver::class);
    }

    public function shipments(): HasMany
    {
        return $this->hasMany(Shipment::class);
    }
}
