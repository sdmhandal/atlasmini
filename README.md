# ATLAS MINI — Sistem Armada, Geofencing, Tracking & Asisten AI

Aplikasi web portofolio full-stack untuk monitoring armada logistik *real-time*, validasi geofencing radius gudang berbasis rumus **Haversine**, pelacakan resi pengiriman, absensi sopir berbasis lokasi, serta asisten AI berbasis **FastAPI** yang terhubung langsung ke API **Laravel**.

## 🚀 Demo Live (Screenshot)

| Dashboard Armada | AI Cek Resi | AI Rekap Sopir |
| :---: | :---: | :---: |
| ![Dashboard](Screenshot/Chatbot-1.png) | ![Resi](Screenshot/Cek%20resi%20Public.png) | ![Ritase](Screenshot/Chatbot-2.png) |
| Peta live + list armada | AI jawab status ATL-2026001: Tiba | AI jawab Budi 2 rit, Rizky 1 rit |

### Absensi Sopir Valid (Radius)
![Absensi](Screenshot/Absensi%20Valid.png)

## Arsitektur Layanan

* **Backend Utama (`Laravel` — port `8000`):** Menyediakan REST API `/api/v1`, skema database (`warehouses`, `vehicles`, `drivers`, `shipments`, `driver_attendances`), logika geofencing radius 150m (`GeofenceService`), simulasi langkah rute, serta auto-update status pengiriman saat armada tiba di radius gudang tujuan.
* **Frontend (`Next.js` + Tailwind CSS + Leaflet.js — `localhost:3000`):** Dashboard peta interaktif dengan *polyline* rute, lingkaran geofence gudang (`WH-CKP`, `WH-BSD`, `WH-CPL`), kontrol simulasi pergerakan truk, halaman cek resi publik, form absensi sopir, dan widget floating **Asisten AI ATLAS**.
* **AI Service (`FastAPI` + Python 3.12 — `localhost:8001`):** Layanan asisten percakapan (`/chat`, `/health`) dengan integrasi *tool calling* ke endpoint Laravel (status resi dan rekap ritase sopir harian) serta *fallback* live API.

## Endpoint API Utama (Laravel `/api/v1`)

* `GET /api/v1/fleet/dashboard` — Data armada, sopir, pengiriman aktif, dan titik gudang geofence.
* `POST /api/v1/fleet/vehicles/{vehicle}/step` — Memajukan simulasi posisi armada ke waypoint rute berikutnya dan mengecek geofence.
* `GET /api/v1/shipments/{trackingNumber}` — Pelacakan status paket berdasarkan nomor resi (contoh: `ATL-2026001`).
* `POST /api/v1/attendances` — Pencatatan & validasi absensi sopir berdasarkan radius gudang (Haversine).
* `GET /api/v1/drivers/{driverId}/summary` — Rekap ritase sopir hari ini.

## Menjalankan Secara Lokal

### 1. Backend Laravel
```powershell
cd "D:\Herd Laravel\atlasmini"
php artisan migrate:fresh --seed
php artisan serve --port=8000
