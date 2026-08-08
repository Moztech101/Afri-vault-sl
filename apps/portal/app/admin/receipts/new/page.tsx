"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function NewReceipt() {
  const router = useRouter();
  const [farmers, setFarmers] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    farmerId: "",
    warehouseId: "",
    cropType: "Rice",
    variety: "",
    grade: "A",
    bagsCount: 1,
    grossWeightKg: 0,
    tareWeightKg: 0,
    moistureContent: 14,
    pricePerKg: 8500,
    advanceAmount: 0,
    qualityNotes: "",
  });

  useEffect(() => {
    fetch(`${API_URL}/farmers`).then((r) => r.json()).then((d) => setFarmers(Array.isArray(d) ? d : []));
    fetch(`${API_URL}/warehouses`).then((r) => r.json()).then((d) => setWarehouses(Array.isArray(d) ? d : []));
  }, []);

  const netWeight = form.grossWeightKg - form.tareWeightKg;
  const grossValue = netWeight * form.pricePerKg;
  const balance = grossValue - form.advanceAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch(`${API_URL}/intake-receipts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create receipt");

      setSuccess(`Receipt created! Receipt #: ${data.receiptNumber}`);
      setTimeout(() => router.push("/admin/receipts"), 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Create Warehouse Receipt</h1>

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl mb-6">
          ✅ {success}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl mb-6">
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Farmer</label>
            <select
              value={form.farmerId}
              onChange={(e) => setForm({ ...form, farmerId: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            >
              <option value="">Select farmer...</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>{f.firstName} {f.lastName} ({f.phoneNumber})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Warehouse</label>
            <select
              value={form.warehouseId}
              onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            >
              <option value="">Select warehouse...</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.warehouseName} - {w.location}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Crop Type</label>
            <select
              value={form.cropType}
              onChange={(e) => setForm({ ...form, cropType: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option>Rice</option>
              <option>Cassava</option>
              <option>Groundnut</option>
              <option>Palm Oil</option>
              <option>Cocoa</option>
              <option>Coffee</option>
              <option>Sweet Potato</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Variety</label>
            <input
              type="text"
              value={form.variety}
              onChange={(e) => setForm({ ...form, variety: e.target.value })}
              placeholder="e.g. NERICA"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Grade</label>
            <select
              value={form.grade}
              onChange={(e) => setForm({ ...form, grade: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option>A</option>
              <option>B</option>
              <option>C</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Bags Count</label>
            <input
              type="number"
              value={form.bagsCount}
              onChange={(e) => setForm({ ...form, bagsCount: Number(e.target.value) })}
              min={1}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Gross Weight (kg)</label>
            <input
              type="number"
              step="0.01"
              value={form.grossWeightKg}
              onChange={(e) => setForm({ ...form, grossWeightKg: Number(e.target.value) })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tare Weight (kg)</label>
            <input
              type="number"
              step="0.01"
              value={form.tareWeightKg}
              onChange={(e) => setForm({ ...form, tareWeightKg: Number(e.target.value) })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Moisture Content (%)</label>
            <input
              type="number"
              step="0.1"
              value={form.moistureContent}
              onChange={(e) => setForm({ ...form, moistureContent: Number(e.target.value) })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Price per kg (Le)</label>
            <input
              type="number"
              step="0.01"
              value={form.pricePerKg}
              onChange={(e) => setForm({ ...form, pricePerKg: Number(e.target.value) })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Advance Payment (Le)</label>
            <input
              type="number"
              step="0.01"
              value={form.advanceAmount}
              onChange={(e) => setForm({ ...form, advanceAmount: Number(e.target.value) })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Quality Notes</label>
          <textarea
            value={form.qualityNotes}
            onChange={(e) => setForm({ ...form, qualityNotes: e.target.value })}
            rows={3}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        {/* Auto-calculated summary */}
        <div className="bg-green-50 rounded-xl p-4 grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-sm text-gray-600">Net Weight</p>
            <p className="text-xl font-bold text-green-700">{netWeight.toFixed(2)} kg</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Gross Value</p>
            <p className="text-xl font-bold text-green-700">Le {grossValue.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Balance</p>
            <p className="text-xl font-bold text-green-700">Le {balance.toFixed(2)}</p>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create Receipt"}
        </button>
      </form>
    </div>
  );
}
