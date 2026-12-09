<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->string('plate_number')->unique();
            $table->string('code')->unique();
            $table->string('type'); // Blind Van, Engkel Box, Fuso
            $table->string('status')->default('idle'); // idle, on_trip, arrived
            $table->decimal('current_lat', 10, 7);
            $table->decimal('current_lng', 10, 7);
            $table->json('route_waypoints')->nullable(); // Array [{lat, lng, label}, ...] untuk simulasi
            $table->unsignedInteger('route_index')->default(0);
            $table->timestamp('last_updated_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicles');
    }
};