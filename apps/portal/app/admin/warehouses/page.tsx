"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function AdminWarehouses() {
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/warehouses`)
      .then((r) => r.json())
      .then((data) => {
        setWarehouses(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSeed = async () => {
    await fetch(`${API_URL}/warehouses/seed`, { method: "POST" });
    window.location.reload();
  };

  if (loading) {
    return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Warehouses</h1>
        <button
          onClick={handleSeed}
          className="bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700 transition"
        >
          ➕ Seed Default Warehouses
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {warehouses.map((w) => (
          <div key={w.id} className="bg-white rounded-xl shadow p-6">
            <h3 className="font-bold text-lg text-gray-800 mb-2">{w.warehouseName}</h3>
            <div className="space-y-1 text-sm text-gray-600">
              <p>📍 {w.location}, {w.district}</p>
              <p>🏭 Capacity: {Number(w.capacityKg).toLocaleString()} kg</p>
              <p>👤 Manager: {w.managerName || "Not assigned"}</p>
              <p>📞 {w.managerPhone || "N/A"}</p>
              <span className={`inline-block px-2 py-1 rounded-full text-xs ${w.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                {w.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
