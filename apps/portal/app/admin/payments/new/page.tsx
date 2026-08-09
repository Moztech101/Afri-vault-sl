"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function NewPayment() {
  const router = useRouter();
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    farmerId: "",
    amountPaid: 0,
    paymentMethod: "Cash",
    processedBy: "",
    notes: "",
  });

  useEffect(() => {
    fetch(`${API_URL}/farmers`)
      .then((r) => r.json())
      .then((data) => setFarmers(Array.isArray(data) ? data : []));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch(`${API_URL}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed");
      setSuccess(`Payment recorded! Le ${Number(form.amountPaid).toLocaleString()} paid.`);
      setTimeout(() => router.push("/admin/payments"), 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Record Payment</h1>
      
      {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl mb-6">✅ {success}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl mb-6">⚠️ {error}</div>}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Farmer</label>
          <select value={form.farmerId} onChange={(e) => setForm({...form, farmerId: e.target.value})} className="w-full px-4 py-3 border border-gray-200 rounded-xl" required>
            <option value="">Select farmer...</option>
            {farmers.map((f) => <option key={f.id} value={f.id}>{f.firstName} {f.lastName} ({f.phoneNumber})</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Amount Paid (Le)</label>
          <input type="number" value={form.amountPaid} onChange={(e) => setForm({...form, amountPaid: Number(e.target.value)})} min={1} className="w-full px-4 py-3 border border-gray-200 rounded-xl" required />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
          <select value={form.paymentMethod} onChange={(e) => setForm({...form, paymentMethod: e.target.value})} className="w-full px-4 py-3 border border-gray-200 rounded-xl">
            <option>Cash</option>
            <option>Orange Money</option>
            <option>Africell Money</option>
            <option>Bank Transfer</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Processed By</label>
          <input type="text" value={form.processedBy} onChange={(e) => setForm({...form, processedBy: e.target.value})} placeholder="Your name" className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
          <textarea value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})} rows={3} className="w-full px-4 py-3 border border-gray-200 rounded-xl" placeholder="Optional notes..."></textarea>
        </div>

        <button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition disabled:opacity-50">
          {loading ? "Recording..." : "Record Payment"}
        </button>
      </form>
    </div>
  );
}
