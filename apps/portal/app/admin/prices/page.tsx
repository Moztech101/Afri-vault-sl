"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function PriceBoard() {
  const [prices, setPrices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/prices`)
      .then((r) => r.json())
      .then((data) => {
        setPrices(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSeed = async () => {
    await fetch(`${API_URL}/prices/seed`, { method: "POST" });
    window.location.reload();
  };

  if (loading) {
    return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Market Price Board</h1>
        <button
          onClick={handleSeed}
          className="bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700 transition"
        >
          🔄 Refresh Prices
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {prices.map((p) => (
          <div key={p.id} className="bg-white rounded-xl shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-gray-800">{p.cropType}</h3>
              <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                Grade {p.grade}
              </span>
            </div>
            <p className="text-gray-500 text-sm mb-1">{p.variety || "Local Variety"}</p>
            <p className="text-3xl font-bold text-green-600 mb-2">
              Le {Number(p.pricePerKg).toLocaleString()}
              <span className="text-sm text-gray-400 font-normal"> /kg</span>
            </p>
            <p className="text-xs text-gray-400">{p.marketLocation} • {new Date(p.date).toLocaleDateString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
