"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function AdminReceipts() {
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/intake-receipts`)
      .then((r) => r.json())
      .then((data) => {
        setReceipts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Warehouse Receipts</h1>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">Receipt #</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Farmer</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Crop</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Net (kg)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Value (Le)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Advance (Le)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Balance (Le)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Date</th>
            </tr>
          </thead>
          <tbody>
            {receipts.map((r) => (
              <tr key={r.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs">{r.receiptNumber}</td>
                <td className="px-4 py-3">{r.farmer?.firstName} {r.farmer?.lastName}</td>
                <td className="px-4 py-3">{r.cropType} {r.variety ? `(${r.variety})` : ""}</td>
                <td className="px-4 py-3">{Number(r.netWeightKg).toFixed(2)}</td>
                <td className="px-4 py-3">{Number(r.grossValue).toFixed(2)}</td>
                <td className="px-4 py-3">{Number(r.advanceAmount).toFixed(2)}</td>
                <td className="px-4 py-3 font-semibold text-green-600">{Number(r.balanceAmount).toFixed(2)}</td>
                <td className="px-4 py-3 text-gray-500">{new Date(r.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
