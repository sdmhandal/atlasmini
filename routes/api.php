<?php

use App\Http\Controllers\Api\FleetController;
use App\Http\Controllers\Api\ShipmentAndAttendanceController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/fleet/dashboard', [FleetController::class, 'dashboard']);
    Route::post('/fleet/vehicles/{vehicle}/step', [FleetController::class, 'stepSimulation']);

    Route::get('/shipments/{trackingNumber}', [ShipmentAndAttendanceController::class, 'track']);
    Route::get('/drivers/{driverId}/summary', [ShipmentAndAttendanceController::class, 'driverSummary']);
    Route::post('/attendances', [ShipmentAndAttendanceController::class, 'storeAttendance']);
});
