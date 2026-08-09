"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function AdminPayments() {
  const [payments, setPayments] = useState<any[]>([]);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/payments`)
      .then((r) => r.json())
      .then((data) => { setPayments(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
    
    fetch(`${API_URL}/farmers`)
      .then((r) => r.json())
      .then((data) => setFarmers(Array.isArray(data) ? data : []));
  }, []);

  const getFarmerName = (farmerId: string) => {
    const f = farmers.find((farmer) => farmer.id === farmerId);
    return f ? `${f.firstName} ${f.lastName}` : farmerId;
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Payment History</h1>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">Date</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Farmer</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Amount (Le)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Method</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Processed By</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Notes</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3">{new Date(p.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3 font-medium">{getFarmerName(p.farmer_id)}</td>
                <td className="px-4 py-3 font-bold text-green-600">Le {Number(p.amount_paid).toLocaleString()}</td>
                <td className="px-4 py-3">{p.payment_method}</td>
                <td className="px-4 py-3">{p.processed_by || "-"}</td>
                <td className="px-4 py-3 text-gray-500">{p.notes || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
