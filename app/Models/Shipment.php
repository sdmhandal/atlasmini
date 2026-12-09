<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Shipment extends Model
{
    protected $fillable = [
        'tracking_number',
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
    ];

    protected $casts = [
        'invoice_amount' => 'integer',
        'estimated_arrival' => 'datetime',
        'arrived_at' => 'datetime',
    ];

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function driver(): BelongsTo
    {
        return $this->belongsTo(Driver::class);
    }

    public function originWarehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class, 'origin_warehouse_id');
    }

    public function destinationWarehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class, 'destination_warehouse_id');
    }
}
