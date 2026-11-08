"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

// Safe fetch: always returns an array, never throws
async function fetchList(url: string): Promise<any[]> {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// Safe fetch for a single object (like stats)
async function fetchObject(url: string): Promise<any | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

const money = (v: any) => `Le ${Number(v || 0).toLocaleString()}`;

export default function StorageFeesPage() {
  const [fees, setFees] = useState<any[]>([]);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);

  const fetchData = async () => {
    const [feesData, farmersData, receiptsData, statsData] = await Promise.all([
      fetchList(`${API_URL}/storage-fees`),
      fetchList(`${API_URL}/farmers`),
      fetchList(`${API_URL}/intake-receipts`),
      fetchObject(`${API_URL}/storage-fees/stats`),
    ]);
    setFees(feesData);
    setFarmers(farmersData);
    setReceipts(receiptsData);
    setStats(statsData);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getFarmerName = (farmerId?: string | null) => {
    if (!farmerId) return "-";
    const f = farmers.find((farmer) => farmer.id === farmerId);
    return f?.full_name || f?.fullName || farmerId.slice(0, 8);
  };

  const getReceiptNumber = (receiptId?: string | null) => {
    if (!receiptId) return "-";
    const r = receipts.find((receipt) => receipt.id === receiptId);
    return r?.receipt_number || r?.receiptNumber || receiptId.slice(0, 8);
  };

  const markAsPaid = async (receiptId?: string | null) => {
    if (!receiptId) return alert("This fee has no receipt linked.");
    if (!confirm("Mark this storage fee as paid?")) return;
    try {
      const res = await fetch(`${API_URL}/storage-fees/pay/${receiptId}`, { method: "POST" });
      if (res.ok) {
        await fetchData();
      } else {
        alert("Failed to mark as paid");
      }
    } catch (e) {
      alert("Network error");
    }
  };

  const recalculateFees = async () => {
    setRecalculating(true);
    try {
      const res = await fetch(`${API_URL}/storage-fees/recalculate`, { method: "POST" });
      const data = await res.json();
      alert(data?.message || "Done");
      await fetchData();
    } catch (e) {
      alert("Failed to recalculate");
    } finally {
      setRecalculating(false);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-2xl font-bold text-gray-800">Storage Fees</h1>
        <button
          onClick={recalculateFees}
          disabled={recalculating}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition disabled:opacity-50"
        >
          {recalculating ? "Recalculating..." : "🔄 Recalculate Fees"}
        </button>
      </div>
      <p className="text-gray-500 mb-6">
        Revenue from warehouse storage — Le 100 per kg per month. Auto-compounds after 30 days.
      </p>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 rounded-xl p-4 text-center">
            <p className="text-xs text-blue-600 font-medium">Total Fees</p>
            <p className="text-lg font-bold text-blue-800">{money(stats.total_fees)}</p>
          </div>
          <div className="bg-orange-50 rounded-xl p-4 text-center">
            <p className="text-xs text-orange-600 font-medium">Pending</p>
            <p className="text-lg font-bold text-orange-800">{money(stats.pending_fees)}</p>
          </div>
          <div className="bg-green-50 rounded-xl p-4 text-center">
            <p className="text-xs text-green-600 font-medium">Paid</p>
            <p className="text-lg font-bold text-green-800">{money(stats.paid_fees)}</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-4 text-center">
            <p className="text-xs text-purple-600 font-medium">Receipts</p>
            <p className="text-lg font-bold text-purple-800">{stats.total_receipts ?? 0}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">Date</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Farmer</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Receipt</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Weight</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Rate</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Months</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Total Fee</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Status</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Action</th>
            </tr>
          </thead>
          <tbody>
            {fees.map((fee) => (
              <tr key={fee.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3">
                  {fee.created_at ? new Date(fee.created_at).toLocaleDateString() : "-"}
                </td>
                <td className="px-4 py-3 font-medium">{getFarmerName(fee.farmer_id)}</td>
                <td className="px-4 py-3 font-mono text-xs">{getReceiptNumber(fee.receipt_id)}</td>
                <td className="px-4 py-3">{Number(fee.net_weight_kg || 0).toFixed(1)} kg</td>
                <td className="px-4 py-3">{money(fee.fee_per_kg_per_month)}/kg</td>
                <td className="px-4 py-3">{fee.months_stored ?? "-"}</td>
                <td className="px-4 py-3 font-bold text-orange-600">{money(fee.total_fee)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      fee.status === "pending"
                        ? "bg-orange-100 text-orange-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {fee.status === "pending" ? "Due" : "Paid"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {fee.status === "pending" && (
                    <button
                      onClick={() => markAsPaid(fee.receipt_id)}
                      className="bg-green-600 text-white text-xs px-3 py-1 rounded-lg hover:bg-green-700 transition"
                    >
                      Mark Paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {fees.length === 0 && (
        <div className="text-center p-12 text-gray-500">
          No storage fees yet. Create a receipt to generate fees!
        </div>
      )}
    </div>
  );
}
