"use client";

import { useState } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function InquiryPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const send = async (e: any) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/marketplace/guest-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, message, website: trap }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data?.message || "Could not send your inquiry. Please try again.");
      else setDone(true);
    } catch {
      setError("Network error. Please try again.");
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-green-700 text-white px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <Link href="/marketplace" className="font-semibold">← Marketplace</Link>
          <span className="text-sm">AgriVault</span>
        </div>
      </div>

      <div className="max-w-xl mx-auto p-4">
        <div className="bg-white rounded-xl shadow p-5">
          {done ? (
            <div className="text-center py-6">
              <p className="text-4xl mb-2">✅</p>
              <h1 className="text-xl font-bold text-gray-800">Thank you!</h1>
              <p className="text-gray-600 mt-2">We received your inquiry and our team will call you soon.</p>
              <Link href="/marketplace" className="inline-block mt-5 bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-semibold">Back to marketplace</Link>
            </div>
          ) : (
            <form onSubmit={send} className="space-y-3">
              <h1 className="text-xl font-bold text-gray-800">Send an inquiry</h1>
              <p className="text-sm text-gray-500">Tell us what you want to buy and we will call you back. No account needed.</p>

              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full px-3 py-2 border rounded-lg" />
              <input required type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number (WhatsApp if possible)" className="w-full px-3 py-2 border rounded-lg" />
              <textarea required rows={4} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="What do you need? e.g. 20 big bags of rice, delivered to Freetown" className="w-full px-3 py-2 border rounded-lg" />

              <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", opacity: 0 }} />

              {error && <p className="text-sm text-red-600">{error}</p>}
              <button type="submit" disabled={busy} className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold disabled:opacity-50">
                {busy ? "Sending..." : "Send inquiry"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
