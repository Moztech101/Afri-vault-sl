"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function BuyerRegister() {
  const router = useRouter();
  const [form, setForm] = useState({
    companyName: "",
    contactPerson: "",
    phone: "",
    email: "",
    password: "",
    buyerType: "trader",
    location: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_URL}/buyer-accounts/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem("agri_buyer", JSON.stringify(data.buyer));
        localStorage.setItem("agri_buyer_token", data.token);
        setSuccess(true);
        setTimeout(() => router.push("/buyer/dashboard"), 1500);
      } else {
        setError(data.message || "Registration failed");
      }
    } catch (e) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm">
          <div className="text-5xl mb-4">🎉</div>
          <h2 className="text-xl font-bold text-green-700 mb-2">Welcome to AgriVault!</h2>
          <p className="text-gray-500">Your buyer account is ready. Redirecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-blue-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-md p-6">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🏪</div>
          <h1 className="text-xl font-bold text-gray-800">Register as a Buyer</h1>
          <p className="text-gray-500 text-sm">Get access to verified farmer produce</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-2 rounded-xl text-sm mb-4 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input required placeholder="Company Name" value={form.companyName}
            onChange={e => setForm({...form, companyName: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
          
          <input placeholder="Contact Person" value={form.contactPerson}
            onChange={e => setForm({...form, contactPerson: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
          
          <input required type="tel" placeholder="Phone Number" value={form.phone}
            onChange={e => setForm({...form, phone: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
          
          <input type="email" placeholder="Email" value={form.email}
            onChange={e => setForm({...form, email: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
          
          <input required type="password" placeholder="Password (min 6 chars)" value={form.password}
            onChange={e => setForm({...form, password: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
          
          <select value={form.buyerType} onChange={e => setForm({...form, buyerType: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl">
            <option value="trader">Trader</option>
            <option value="exporter">Exporter</option>
            <option value="processor">Processor</option>
            <option value="retailer">Retailer</option>
          </select>
          
          <input placeholder="Location (e.g. Freetown)" value={form.location}
            onChange={e => setForm({...form, location: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl" />

          <button type="submit" disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
            {loading ? "Creating Account..." : "Create Buyer Account"}
          </button>
        </form>

        <div className="mt-4 text-center text-sm">
          <p className="text-gray-500">Already have an account? <Link href="/buyer/login" className="text-blue-600 hover:underline">Sign In</Link></p>
          <p className="mt-2"><Link href="/" className="text-gray-400 hover:underline">← Back to Home</Link></p>
        </div>
      </div>
    </div>
  );
}
