"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AgentLogin() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Simple local auth for agents (you can connect to backend later)
    if (phone.length >= 8 && pin === "1234") {
      localStorage.setItem("agri_agent", JSON.stringify({ phone, name: "Field Agent" }));
      router.push("/agent/dashboard");
    } else {
      setError("Invalid phone or PIN. Try PIN: 1234");
    }
  };

  return (
    <div className="min-h-screen bg-orange-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-sm p-6">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">📱</div>
          <h1 className="text-xl font-bold text-gray-800">Field Agent</h1>
          <p className="text-gray-500 text-sm">Offline-first farmer registration</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-sm mb-4 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <input type="tel" required placeholder="Phone Number" value={phone}
            onChange={e => setPhone(e.target.value)}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
          
          <input type="password" required placeholder="PIN (default: 1234)" value={pin}
            onChange={e => setPin(e.target.value)}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl" />

          <button type="submit" className="w-full bg-orange-600 text-white py-3 rounded-xl font-bold hover:bg-orange-700">
            Start Work
          </button>
        </form>

        <div className="mt-4 text-center text-sm">
          <Link href="/" className="text-gray-400 hover:underline">← Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
