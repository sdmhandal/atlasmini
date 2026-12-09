"use client";

import React, { useState, useRef, useEffect } from "react";
import { Bot, Send, X, MessageSquare, Sparkles } from "lucide-react";

interface ChatMessage {
    id: string;
    role: "user" | "assistant";
    text: string;
    engine?: string;
}

const AI_API_URL =
    process.env.NEXT_PUBLIC_AI_API_URL || "http://127.0.0.1:8001";

const QUICK_PROMPTS = [
    "Cek resi ATL-2026001",
    "Budi hari ini narik berapa rit?",
    "Rizky hari ini narik berapa rit?",
];

export default function AiAssistantWidget() {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: "welcome",
            role: "assistant",
            text: "Halo! Saya Asisten AI **ATLAS MINI**. Tanya status resi (mis. `ATL-2026001`) atau jumlah ritase sopir hari ini.",
        },
    ]);

    const bottomRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isOpen]);

    async function sendMessage(customText?: string) {
        const text = (customText ?? input).trim();
        if (!text || loading) return;

        const userMsg: ChatMessage = {
            id: `${Date.now()}-u`,
            role: "user",
            text,
        };

        setMessages((prev) => [...prev, userMsg]);
        if (!customText) setInput("");
        setLoading(true);

        try {
            const res = await fetch(`${AI_API_URL}/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: text }),
            });

            if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            }

            const data = await res.json();
            setMessages((prev) => [
                ...prev,
                {
                    id: `${Date.now()}-a`,
                    role: "assistant",
                    text: data.reply || "Tidak ada balasan dari asisten AI.",
                    engine: data.engine,
                },
            ]);
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    id: `${Date.now()}-err`,
                    role: "assistant",
                    text: `Gagal terhubung ke layanan AI FastAPI di \`${AI_API_URL}\`. Pastikan server Uvicorn port 8001 sedang berjalan.`,
                },
            ]);
        } finally {
            setLoading(false);
        }
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        void sendMessage();
    }

    return (
        <div className="fixed bottom-5 right-5 z-50">
            {!isOpen ? (
                <button
                    type="button"
                    onClick={() => setIsOpen(true)}
                    className="flex items-center gap-2 rounded-full bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-blue-700"
                >
                    <MessageSquare className="h-4 w-4" />
                    <span>Asisten AI ATLAS</span>
                </button>
            ) : (
                <div className="flex h-[460px] w-[350px] sm:w-[380px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                    {/* Header */}
                    <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
                        <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
                                <Bot className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold leading-tight">
                                    Asisten AI ATLAS MINI
                                </p>
                                <p className="text-[11px] text-slate-300">
                                    FastAPI + Live Laravel API
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            aria-label="Tutup chat"
                            className="rounded-lg p-1 text-slate-300 transition hover:bg-slate-800 hover:text-white"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Quick Prompts */}
                    <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 px-3 py-2">
                        {QUICK_PROMPTS.map((q) => (
                            <button
                                key={q}
                                type="button"
                                onClick={() => void sendMessage(q)}
                                disabled={loading}
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 transition hover:border-blue-300 hover:text-blue-700 disabled:opacity-50"
                            >
                                <Sparkles className="h-3 w-3 text-blue-500" />
                                <span>{q}</span>
                            </button>
                        ))}
                    </div>

                    {/* Messages */}
                    <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-sm">
                        {messages.map((m) => (
                            <div
                                key={m.id}
                                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"
                                    }`}
                            >
                                <div
                                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 leading-relaxed whitespace-pre-line ${m.role === "user"
                                            ? "bg-blue-600 text-white"
                                            : "bg-slate-100 text-slate-800"
                                        }`}
                                >
                                    {m.text.replace(/\*\*/g, "")}
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="flex justify-start">
                                <div className="rounded-2xl bg-slate-100 px-3.5 py-2 text-xs text-slate-500">
                                    Sedang mengecek data ke sistem...
                                </div>
                            </div>
                        )}
                        <div ref={bottomRef} />
                    </div>

                    {/* Input */}
                    <form
                        onSubmit={handleSubmit}
                        className="flex items-center gap-2 border-t border-slate-200 p-2.5"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ketik resi atau tanya ritase sopir..."
                            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                        <button
                            type="submit"
                            disabled={loading || !input.trim()}
                            aria-label="Kirim pesan"
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-50"
                        >
                            <Send className="h-4 w-4" />
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}