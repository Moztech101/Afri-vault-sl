"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function AgentLogin() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/agents/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim(), pin: pin.trim() }),
      });
      const data = await res.json().catch(() => null);

      if (res.ok && data?.success && data.agent) {
        const a = data.agent;
        localStorage.setItem(
          "agri_agent",
          JSON.stringify({ id: a.id, name: a.fullName, fullName: a.fullName, phone: a.phone, district: a.district })
        );
        router.push("/agent/dashboard");
      } else {
        setError(data?.message || "Invalid phone or PIN");
      }
    } catch {
      setError("No connection. Please try again when you have signal.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-orange-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-sm p-6">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">📱</div>
          <h1 className="text-xl font-bold text-gray-800">Field Agent</h1>
          <p className="text-gray-500 text-sm">Sign in to register farmers</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-sm mb-4 text-center">{error}</div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="tel"
            required
            placeholder="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl"
          />
          <input
            type="password"
            required
            inputMode="numeric"
            placeholder="PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-600 text-white py-3 rounded-xl font-bold hover:bg-orange-700 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Start Work"}
          </button>
        </form>

        <div className="mt-4 text-center text-sm">
          <Link href="/" className="text-gray-400 hover:underline">← Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
