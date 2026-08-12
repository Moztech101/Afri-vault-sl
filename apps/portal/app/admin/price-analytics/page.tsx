"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function PriceAnalyticsPage() {
  const [trends, setTrends] = useState<any>(null);
  const [currentPrices, setCurrentPrices] = useState<any[]>([]);
  const [changes, setChanges] = useState<any[]>([]);
  const [selectedCrop, setSelectedCrop] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [trendsRes, currentRes, changesRes] = await Promise.all([
        fetch(`${API_URL}/price-history/trends`),
        fetch(`${API_URL}/price-history/current`),
        fetch(`${API_URL}/price-history/changes`),
      ]);
      setTrends(await trendsRes.json());
      setCurrentPrices(Array.isArray(await currentRes.json()) ? await currentRes.json() : []);
      setChanges(Array.isArray(await changesRes.json()) ? await changesRes.json() : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const renderChart = (data: any[], label: string, color: string) => {
    if (!data || data.length === 0) return <p className="text-gray-400 text-sm">No data</p>;
    const maxPrice = Math.max(...data.map(d => Number(d.avg_price)));
    const minPrice = Math.min(...data.map(d => Number(d.avg_price)));
    const range = maxPrice - minPrice || 1;

    return (
      <div className="mt-4">
        <h4 className="text-sm font-medium text-gray-600 mb-2">{label}</h4>
        <div className="flex items-end gap-1 h-32">
          {data.slice(0, 20).reverse().map((d, i) => {
            const height = ((Number(d.avg_price) - minPrice) / range) * 100;
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className={`w-full rounded-t ${color}`}
                  style={{ height: `${Math.max(height, 5)}%` }}
                  title={`${d.date}: Le ${Number(d.avg_price).toLocaleString()}`}
                />
                <span className="text-[10px] text-gray-400 rotate-45 origin-left translate-y-2">
                  {d.date?.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  const uniqueCrops = [...new Set(currentPrices.map(p => p.crop_type))];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">📈 Live Price Analytics</h1>
      <p className="text-gray-500 mb-6">Real-time price trends and market movements</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {changes.map((p) => (
          <div key={p.crop_type} className="bg-white rounded-xl shadow p-4">
            <p className="text-xs text-gray-500 font-medium">{p.crop_type}</p>
            <p className="text-xl font-bold text-gray-800">Le {Number(p.current_price).toLocaleString()}</p>
            <p className={`text-xs font-bold ${Number(p.change_percent) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {Number(p.change_percent) >= 0 ? '▲' : '▼'} {Math.abs(Number(p.change_percent)).toFixed(2)}%
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow p-4 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Crop</label>
        <select value={selectedCrop} onChange={e => setSelectedCrop(e.target.value)}
          className="w-full md:w-64 px-3 py-2 border rounded-lg">
          <option value="">All Crops</option>
          {uniqueCrops.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="font-bold text-gray-800">🌾 Farmgate Prices</h3>
          <p className="text-xs text-gray-500 mb-2">What farmers receive</p>
          {renderChart(
            selectedCrop 
              ? trends?.farmgate?.filter((d: any) => d.crop_type === selectedCrop) 
              : trends?.farmgate,
            "Price per kg over time",
            "bg-green-500"
          )}
        </div>
        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="font-bold text-gray-800">🏭 Wholesale Prices</h3>
          <p className="text-xs text-gray-500 mb-2">What buyers pay</p>
          {renderChart(
            selectedCrop 
              ? trends?.wholesale?.filter((d: any) => d.crop_type === selectedCrop) 
              : trends?.wholesale,
            "Price per kg over time",
            "bg-blue-500"
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden mt-6">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold">Crop</th>
              <th className="px-4 py-3 font-semibold">Current Price</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Last Updated</th>
            </tr>
          </thead>
          <tbody>
            {currentPrices.map((p, i) => (
              <tr key={i} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{p.crop_type} {p.variety || ''}</td>
                <td className="px-4 py-3 font-bold">Le {Number(p.price_per_kg).toLocaleString()}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${p.price_type === 'farmgate' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                    {p.price_type}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs">{new Date(p.recorded_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
