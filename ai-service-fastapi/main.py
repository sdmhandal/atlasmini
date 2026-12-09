import os
import re
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()

LARAVEL_API_BASE = os.getenv("LARAVEL_API_BASE", "http://atlasmini.test/api/v1").rstrip("/")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()

app = FastAPI(title="ATLAS MINI AI Assistant (FastAPI + RAG/Tools)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str


def fetch_shipment_tracking(tracking_number: str) -> dict:
    """Ambil status pengiriman & lokasi armada real-time dari backend Laravel berdasarkan nomor resi."""
    code = tracking_number.strip().upper()
    url = f"{LARAVEL_API_BASE}/shipments/{code}"
    with httpx.Client(timeout=8.0) as client:
        resp = client.get(url)
        if resp.status_code == 404:
            return {"found": False, "tracking_number": code, "message": "Nomor resi tidak ditemukan."}
        resp.raise_for_status()
        data = resp.json()
        data["found"] = True
        return data


def fetch_driver_daily_summary(driver_id: int) -> dict:
    """Ambil rekap jumlah ritase (shipment) sopir hari ini dari backend Laravel berdasarkan driver_id."""
    url = f"{LARAVEL_API_BASE}/drivers/{int(driver_id)}/summary"
    with httpx.Client(timeout=8.0) as client:
        resp = client.get(url)
        if resp.status_code == 404:
            return {"found": False, "driver_id": driver_id, "message": "Data sopir tidak ditemukan."}
        resp.raise_for_status()
        data = resp.json()
        data["found"] = True
        return data


def fallback_assistant(user_message: str) -> tuple[str, list[dict]]:
    """Fallback yang langsung memanggil API Laravel meski API key Gemini belum diisi."""
    tool_logs: list[dict] = []

    resi_match = re.search(r"\bATL-\d+\b", user_message.upper())
    if resi_match:
        resi = resi_match.group(0)
        data = fetch_shipment_tracking(resi)
        tool_logs.append({"tool": "fetch_shipment_tracking", "input": {"tracking_number": resi}, "output": data})
        if not data.get("found"):
            return f"Maaf, nomor resi **{resi}** tidak ditemukan di sistem ATLAS MINI.", tool_logs

        s = data["shipment"]
        status_map = {
            "pending": "Menunggu Berangkat",
            "in_transit": "Sedang Dalam Perjalanan",
            "arrived": "Sudah Sampai di Gudang Tujuan",
        }
        status_text = status_map.get(s.get("status"), s.get("status"))
        lokasi = s.get("current_location_label") or "-"
        tujuan = (s.get("destination_warehouse") or {}).get("name", "-")
        sopir = (s.get("driver") or {}).get("name", "-")
        plat = (s.get("vehicle") or {}).get("plate_number", "-")
        jarak = data.get("distance_to_destination_meters")
        jarak_info = f" Sisa jarak ke tujuan sekitar **{int(round(jarak)):,} meter**." if jarak is not None else ""

        reply = (
            f"Paket resi **{resi}** ({s.get('item_summary')}) berstatus **{status_text}**. "
            f"Posisi terkini berada di **{lokasi}** menuju **{tujuan}** bersama sopir **{sopir}** ({plat}).{jarak_info}"
        )
        return reply, tool_logs

    lower_msg = user_message.lower()
    if any(k in lower_msg for k in ["rit", "ritase", "sopir", "narik", "budi", "rizky", "andi"]):
        driver_id = 1
        if "rizky" in lower_msg or "id 2" in lower_msg:
            driver_id = 2
        elif "andi" in lower_msg or "id 3" in lower_msg:
            driver_id = 3
        else:
            id_match = re.search(r"\b([1-3])\b", lower_msg)
            if id_match:
                driver_id = int(id_match.group(1))

        data = fetch_driver_daily_summary(driver_id)
        tool_logs.append({"tool": "fetch_driver_daily_summary", "input": {"driver_id": driver_id}, "output": data})
        if not data.get("found"):
            return "Data sopir tidak ditemukan.", tool_logs

        driver_name = (data.get("driver") or {}).get("name", f"Sopir #{driver_id}")
        plate = ((data.get("driver") or {}).get("vehicle") or {}).get("plate_number", "-")
        reply = (
            f"Rekap hari ini ({data.get('date')}) untuk sopir **{driver_name}** (armada **{plate}**): "
            f"total **{data.get('total_rit', 0)} rit** "
            f"({data.get('arrived_rit', 0)} rit sudah sampai, {data.get('in_transit_rit', 0)} rit sedang jalan)."
        )
        return reply, tool_logs

    return (
        "Halo! Saya Asisten AI **ATLAS MINI**. Silakan tanya status paket dengan menyebut nomor resi "
        "(contoh: *'Cek resi ATL-2026001'*) atau cek ritase sopir hari ini (contoh: *'Budi hari ini narik berapa rit?'*).",
        tool_logs,
    )


@app.get("/health")
def health():
    return {"status": "ok", "laravel_api": LARAVEL_API_BASE}


@app.post("/chat")
def chat(req: ChatRequest):
    if GEMINI_API_KEY and not GEMINI_API_KEY.startswith("ISI_API_KEY"):
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=GEMINI_API_KEY)
            system_instruction = (
                "Kamu adalah Asisten Operasional & Customer Service logistik ATLAS MINI. "
                "Gunakan tool fetch_shipment_tracking jika ditanya nomor resi (format ATL-XXXX), "
                "dan fetch_driver_daily_summary (1=Budi Santoso, 2=Rizky Pratama, 3=Andi Wijaya) "
                "jika ditanya ritase/tugas sopir hari ini. Jawab singkat, ramah, akurat dalam Bahasa Indonesia."
            )
            response = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=req.message,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    tools=[fetch_shipment_tracking, fetch_driver_daily_summary],
                    temperature=0.2,
                ),
            )
            if response.text:
                return {"reply": response.text, "engine": "gemini-tool-calling", "tool_logs": []}
        except Exception:
            pass

    reply, tool_logs = fallback_assistant(req.message)
    return {"reply": reply, "engine": "laravel-live-rag-fallback", "tool_logs": tool_logs}