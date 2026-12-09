"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { MapPin, Navigation, PackageSearch, ShieldCheck, Truck } from "lucide-react";
import type { VehicleItem, WarehouseItem } from "@/components/LiveFleetMap";

const LiveFleetMap = dynamic(() => import("@/components/LiveFleetMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[430px] w-full items-center justify-center rounded-xl border bg-slate-50 text-sm text-slate-500">
      Memuat peta OpenStreetMap & Leaflet...
    </div>
  ),
});

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://atlasmini.test/api/v1";

function formatStatusLabel(status: string): string {
  if (status === "on_trip" || status === "in_transit") return "Jalan";
  if (status === "arrived") return "Sampai";
  return "Berhenti";
}

export default function AtlasMiniPage() {
  const [activeTab, setActiveTab] = useState<"fleet" | "tracking" | "attendance">("fleet");

  // State Dashboard Armada
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
  const [steppingId, setSteppingId] = useState<number | null>(null);
  const [fleetBanner, setFleetBanner] = useState<string | null>(null);

  // State Cek Resi Publik
  const [resiInput, setResiInput] = useState("ATL-2026001");
  const [trackingResult, setTrackingResult] = useState<any>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [loadingTrack, setLoadingTrack] = useState(false);

  // State Absensi Radius Sopir
  const [driverId, setDriverId] = useState("1");
  const [warehouseId, setWarehouseId] = useState("1");
  const [attType, setAttType] = useState<"clock_in" | "clock_out">("clock_in");
  const [latInput, setLatInput] = useState("-6.2248200");
  const [lngInput, setLngInput] = useState("106.5194300");
  const [attResponse, setAttResponse] = useState<any>(null);
  const [submittingAtt, setSubmittingAtt] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/fleet/dashboard`, { cache: "no-store" });
      const data = await res.json();
      setVehicles(data.vehicles ?? []);
      setWarehouses(data.warehouses ?? []);
      if (!selectedVehicleId && data.vehicles?.length) {
        setSelectedVehicleId(data.vehicles[0].id);
      }
      if (data.warehouses?.length && !warehouseId) {
        setWarehouseId(String(data.warehouses[0].id));
      }
    } catch {
      setFleetBanner("Gagal terhubung ke API Laravel di " + API_BASE);
    }
  }, [selectedVehicleId, warehouseId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleStepVehicle(vehicleId: number, reset = false) {
    setSteppingId(vehicleId);
    setFleetBanner(null);
    try {
      const res = await fetch(`${API_BASE}/fleet/vehicles/${vehicleId}/step`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ reset }),
      });
      const data = await res.json();
      if (data.arrived_at_warehouse) {
        setFleetBanner(
          `Armada ${data.vehicle?.code} masuk radius gudang tujuan (${data.distance_to_destination_meters}m) — Status otomatis berubah jadi "Sampai"!`
        );
      } else if (reset) {
        setFleetBanner(`Posisi armada ${data.vehicle?.code} direset ke titik awal rute.`);
      }
      await loadDashboard();
    } finally {
      setSteppingId(null);
    }
  }

  async function handleTrackResi(e: React.FormEvent) {
    e.preventDefault();
    if (!resiInput.trim()) return;
    setLoadingTrack(true);
    setTrackingError(null);
    setTrackingResult(null);
    try {
      const res = await fetch(`${API_BASE}/shipments/${encodeURIComponent(resiInput.trim())}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setTrackingError(data.message || "Resi tidak ditemukan.");
      } else {
        setTrackingResult(data);
      }
    } catch {
      setTrackingError("Gagal mengambil data resi dari server.");
    } finally {
      setLoadingTrack(false);
    }
  }

  function applyWarehousePreset(mode: "inside" | "outside") {
    const wh = warehouses.find((w) => String(w.id) === warehouseId) ?? warehouses[0];
    if (!wh) return;
    if (mode === "inside") {
      // Koordinat sangat dekat (~10m) di dalam radius gudang
      setLatInput((Number(wh.latitude) + 0.00005).toFixed(7));
      setLngInput((Number(wh.longitude) + 0.00005).toFixed(7));
    } else {
      // Koordinat jauh (~3-4 km) di luar radius gudang untuk uji penolakan
      setLatInput((Number(wh.latitude) + 0.032).toFixed(7));
      setLngInput((Number(wh.longitude) + 0.025).toFixed(7));
    }
  }

  async function handleAttendanceSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingAtt(true);
    setAttResponse(null);
    try {
      const res = await fetch(`${API_BASE}/attendances`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          driver_id: Number(driverId),
          warehouse_id: Number(warehouseId),
          type: attType,
          lat: Number(latInput),
          lng: Number(lngInput),
        }),
      });
      const data = await res.json();
      setAttResponse({ httpStatus: res.status, ...data });
    } catch {
      setAttResponse({ accepted: false, attendance: { note: "Gagal mengirim absensi." } });
    } finally {
      setSubmittingAtt(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
              ATLAS MINI
            </span>
            <h1 className="mt-1 text-xl font-bold">
              Sistem Armada, Geofencing & Tracking Logistik
            </h1>
          </div>

          <nav className="flex gap-2">
            <button
              onClick={() => setActiveTab("fleet")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${activeTab === "fleet"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
            >
              <Truck className="h-4 w-4" /> Dashboard Armada
            </button>
            <button
              onClick={() => setActiveTab("tracking")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${activeTab === "tracking"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
            >
              <PackageSearch className="h-4 w-4" /> Cek Resi Publik
            </button>
            <button
              onClick={() => setActiveTab("attendance")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${activeTab === "attendance"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
            >
              <ShieldCheck className="h-4 w-4" /> Absensi Radius Sopir
            </button>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-6">
        {activeTab === "fleet" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              {fleetBanner && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                  {fleetBanner}
                </div>
              )}
              <LiveFleetMap
                vehicles={vehicles}
                warehouses={warehouses}
                selectedVehicleId={selectedVehicleId}
                onSelectVehicle={setSelectedVehicleId}
              />
            </div>

            <div className="space-y-3 lg:col-span-4">
              <h2 className="text-base font-semibold">Armada & Simulasi Pergerakan</h2>
              {vehicles.map((v) => {
                const label = formatStatusLabel(v.status);
                const badgeClass =
                  v.status === "arrived"
                    ? "bg-emerald-100 text-emerald-800"
                    : v.status === "on_trip"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-amber-100 text-amber-800";

                return (
                  <div
                    key={v.id}
                    onClick={() => setSelectedVehicleId(v.id)}
                    className={`cursor-pointer rounded-xl border bg-white p-4 shadow-sm transition ${selectedVehicleId === v.id ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-200"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold">
                          {v.code} · {v.plate_number}
                        </p>
                        <p className="text-xs text-slate-500">
                          {v.type} — Sopir: {v.driver?.name ?? "-"}
                        </p>
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
                        {label}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-600">
                      Titik rute #{v.route_index} · {Number(v.current_lat).toFixed(5)}, {Number(v.current_lng).toFixed(5)}
                    </p>

                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={steppingId === v.id || v.status === "arrived"}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStepVehicle(v.id, false);
                        }}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        {steppingId === v.id ? "Memproses..." : "Simulasi Jalan"}
                      </button>
                      <button
                        type="button"
                        disabled={steppingId === v.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStepVehicle(v.id, true);
                        }}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "tracking" && (
          <div className="mx-auto max-w-2xl rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold">Lacak Status Pengiriman (No. Resi)</h2>
            <p className="mt-1 text-sm text-slate-500">
              Coba resi contoh: <code className="rounded bg-slate-100 px-1.5 py-0.5">ATL-2026001</code> atau{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5">ATL-2026003</code>
            </p>

            <form onSubmit={handleTrackResi} className="mt-4 flex gap-2">
              <input
                type="text"
                value={resiInput}
                onChange={(e) => setResiInput(e.target.value)}
                placeholder="Masukkan No. Resi (misal: ATL-2026001)"
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={loadingTrack}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {loadingTrack ? "Mencari..." : "Lacak"}
              </button>
            </form>

            {trackingError && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{trackingError}</p>
            )}

            {trackingResult?.shipment && (
              <div className="mt-5 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-base">
                    {trackingResult.shipment.tracking_number}
                  </span>
                  <span className="rounded-full bg-blue-100 px-3 py-0.5 text-xs font-semibold text-blue-800">
                    {formatStatusLabel(trackingResult.shipment.status)}
                  </span>
                </div>
                <p>
                  <strong>Posisi Terkini:</strong>{" "}
                  {trackingResult.shipment.current_location_label || "-"}
                </p>
                <p>
                  <strong>Rute:</strong> {trackingResult.shipment.origin_warehouse?.name} &rarr;{" "}
                  {trackingResult.shipment.destination_warehouse?.name}
                </p>
                <p>
                  <strong>Armada & Sopir:</strong> {trackingResult.shipment.vehicle?.plate_number ?? "-"} (
                  {trackingResult.shipment.driver?.name ?? "-"})
                </p>
                {trackingResult.distance_to_destination_meters !== null && (
                  <p>
                    <strong>Jarak ke Gudang Tujuan:</strong>{" "}
                    {Number(trackingResult.distance_to_destination_meters).toLocaleString("id-ID")} meter
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "attendance" && (
          <div className="mx-auto max-w-xl rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold">Absensi Sopir Berbasis Radius Gudang</h2>
            <p className="mt-1 text-sm text-slate-500">
              Absen di luar radius gudang akan ditolak otomatis oleh validasi Haversine di Laravel.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyWarehousePreset("inside")}
                className="flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <MapPin className="h-3.5 w-3.5" /> Preset: Di Dalam Radius Gudang
              </button>
              <button
                type="button"
                onClick={() => applyWarehousePreset("outside")}
                className="flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
              >
                <MapPin className="h-3.5 w-3.5" /> Preset: Di Luar Radius (Uji Tolak)
              </button>
            </div>

            <form onSubmit={handleAttendanceSubmit} className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium">ID Sopir</label>
                  <select
                    value={driverId}
                    onChange={(e) => setDriverId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="1">1 - Budi Santoso</option>
                    <option value="2">2 - Rizky Pratama</option>
                    <option value="3">3 - Andi Wijaya</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Gudang Tujuan Absen</label>
                  <select
                    value={warehouseId}
                    onChange={(e) => setWarehouseId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.code} - {w.name} ({w.radius_meters}m)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-medium">Tipe</label>
                  <select
                    value={attType}
                    onChange={(e) => setAttType(e.target.value as "clock_in" | "clock_out")}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="clock_in">Clock In</option>
                    <option value="clock_out">Clock Out</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Latitude</label>
                  <input
                    type="text"
                    value={latInput}
                    onChange={(e) => setLatInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Longitude</label>
                  <input
                    type="text"
                    value={lngInput}
                    onChange={(e) => setLngInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingAtt}
                className="w-full rounded-lg bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700"
              >
                {submittingAtt ? "Mengirim Absensi..." : "Kirim Absensi Lokasi"}
              </button>
            </form>

            {attResponse && (
              <div
                className={`mt-4 rounded-xl border p-4 text-sm ${attResponse.accepted
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-rose-300 bg-rose-50 text-rose-900"
                  }`}
              >
                <p className="font-bold">
                  {attResponse.accepted ? "ABSENSI DITERIMA (VALID)" : "ABSENSI DITOLAK (DI LUAR RADIUS)"}
                </p>
                <p className="mt-1">{attResponse.attendance?.note}</p>
                {attResponse.attendance?.distance_meters !== undefined && (
                  <p className="mt-1 text-xs">
                    Jarak terhitung: {attResponse.attendance.distance_meters} meter
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}