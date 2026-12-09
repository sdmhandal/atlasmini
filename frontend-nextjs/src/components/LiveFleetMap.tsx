"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface WarehouseItem {
    id: number;
    name: string;
    code: string;
    latitude: number;
    longitude: number;
    radius_meters: number;
}

export interface VehicleItem {
    id: number;
    plate_number: string;
    code: string;
    type: string;
    status: "idle" | "on_trip" | "arrived" | string;
    current_lat: number;
    current_lng: number;
    route_waypoints?: Array<{ lat: number; lng: number; label?: string }>;
    route_index: number;
    last_updated_at?: string | null;
    driver?: { id: number; name: string; phone?: string } | null;
}

interface LiveFleetMapProps {
    vehicles: VehicleItem[];
    warehouses: WarehouseItem[];
    selectedVehicleId?: number | null;
    onSelectVehicle?: (id: number) => void;
}

const STATUS_COLOR: Record<string, string> = {
    on_trip: "#2563eb", // Biru - Jalan
    arrived: "#16a34a", // Hijau - Sampai
    idle: "#d97706",    // Amber - Berhenti
};

export default function LiveFleetMap({
    vehicles,
    warehouses,
    selectedVehicleId,
    onSelectVehicle,
}: LiveFleetMapProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<L.Map | null>(null);
    const layerGroupRef = useRef<L.LayerGroup | null>(null);

    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
            center: [-6.255, 106.645],
            zoom: 11,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19,
        }).addTo(map);

        layerGroupRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;

        return () => {
            map.remove();
            mapRef.current = null;
            layerGroupRef.current = null;
        };
    }, []);

    useEffect(() => {
        const map = mapRef.current;
        const group = layerGroupRef.current;
        if (!map || !group) return;

        group.clearLayers();

        // 1. Gambar lingkaran geofence gudang
        warehouses.forEach((wh) => {
            const lat = Number(wh.latitude);
            const lng = Number(wh.longitude);
            const radius = Number(wh.radius_meters || 150);

            L.circle([lat, lng], {
                radius,
                color: "#0f766e",
                fillColor: "#14b8a6",
                fillOpacity: 0.2,
                weight: 2,
            })
                .bindPopup(
                    `<strong>${wh.code} - ${wh.name}</strong><br/>Radius Geofence: ${radius}m`
                )
                .addTo(group);

            L.circleMarker([lat, lng], {
                radius: 6,
                color: "#0f766e",
                fillColor: "#0f766e",
                fillOpacity: 1,
            })
                .bindTooltip(wh.code, { permanent: true, direction: "top", offset: [0, -6] })
                .addTo(group);
        });

        // 2. Gambar rute & marker posisi truk
        vehicles.forEach((v) => {
            const lat = Number(v.current_lat);
            const lng = Number(v.current_lng);
            const color = STATUS_COLOR[v.status] ?? "#475569";
            const isSelected = selectedVehicleId === v.id;

            if (Array.isArray(v.route_waypoints) && v.route_waypoints.length > 1) {
                const lineCoords = v.route_waypoints.map((p) => [
                    Number(p.lat),
                    Number(p.lng),
                ]) as [number, number][];

                L.polyline(lineCoords, {
                    color,
                    weight: isSelected ? 4 : 2.5,
                    dashArray: v.status === "on_trip" ? undefined : "6 6",
                    opacity: 0.75,
                }).addTo(group);
            }

            const marker = L.circleMarker([lat, lng], {
                radius: isSelected ? 11 : 9,
                color: "#ffffff",
                weight: 2,
                fillColor: color,
                fillOpacity: 0.95,
            })
                .bindPopup(
                    `<strong>${v.code} (${v.plate_number})</strong><br/>
           Tipe: ${v.type}<br/>
           Sopir: ${v.driver?.name ?? "-"}<br/>
           Status: <b>${v.status}</b>`
                )
                .bindTooltip(`${v.code} · ${v.plate_number}`, {
                    permanent: true,
                    direction: "right",
                    offset: [8, 0],
                });

            marker.on("click", () => {
                onSelectVehicle?.(v.id);
            });

            marker.addTo(group);
        });

        if (selectedVehicleId) {
            const target = vehicles.find((item) => item.id === selectedVehicleId);
            if (target) {
                map.panTo([Number(target.current_lat), Number(target.current_lng)], {
                    animate: true,
                });
            }
        }
    }, [vehicles, warehouses, selectedVehicleId, onSelectVehicle]);

    return (
        <div
            ref={containerRef}
            className="h-[430px] w-full rounded-xl border border-slate-200 shadow-sm z-0"
        />
    );
}