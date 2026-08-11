"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function TradingPage() {
  const [stock, setStock] = useState<any[]>([]);
  const [buyers, setBuyers] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [profitByCrop, setProfitByCrop] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sellModal, setSellModal] = useState<any>(null);
  const [sellPrice, setSellPrice] = useState("");
  const [selectedBuyer, setSelectedBuyer] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [stockRes, buyersRes, statsRes, profitRes] = await Promise.all([
        fetch(`${API_URL}/company-stock`),
        fetch(`${API_URL}/buyers/active`),
        fetch(`${API_URL}/company-stock/stats`),
        fetch(`${API_URL}/company-stock/profit-by-crop`),
      ]);
      
      const stockData = await stockRes.json();
      const buyersData = await buyersRes.json();
      const statsData = await statsRes.json();
      const profitData = await profitRes.json();

      setStock(Array.isArray(stockData) ? stockData : []);
      setBuyers(Array.isArray(buyersData) ? buyersData : []);
      setStats(statsData);
      setProfitByCrop(Array.isArray(profitData) ? profitData : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const openSellModal = (item: any) => {
    setSellModal(item);
    setSellPrice(String(Math.ceil(Number(item.purchase_price_per_kg) * 1.2)));
    setSelectedBuyer(buyers.length > 0 ? buyers[0].id : "");
  };

  const handleSell = async () => {
    if (!sellModal || !selectedBuyer || !sellPrice) return;
    try {
      const res = await fetch(`${API_URL}/company-stock/sell/${sellModal.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ buyerId: selectedBuyer, sellingPricePerKg: Number(sellPrice) }),
      });
      if (res.ok) {
        const data = await res.json();
        alert(`SOLD! Profit: Le ${Number(data.profit).toLocaleString()} (${Number(data.marginPercent).toFixed(1)}% margin)`);
        setSellModal(null);
        fetchData();
      } else {
        alert('Sale failed');
      }
    } catch (e) {
      alert('Network error');
    }
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">💹 AgriVault Trading</h1>
      <p className="text-gray-500 mb-6">Buy from farmers → Store → Sell to buyers → Profit!</p>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 rounded-xl p-4 text-center">
            <p className="text-xs text-blue-600 font-medium">Total Invested</p>
            <p className="text-lg font-bold text-blue-800">Le {Number(stats.total_invested || 0).toLocaleString()}</p>
          </div>
          <div className="bg-green-50 rounded-xl p-4 text-center">
            <p className="text-xs text-green-600 font-medium">Total Revenue</p>
            <p className="text-lg font-bold text-green-800">Le {Number(stats.total_revenue || 0).toLocaleString()}</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-4 text-center">
            <p className="text-xs text-purple-600 font-medium">Total Profit</p>
            <p className="text-lg font-bold text-purple-800">Le {Number(stats.total_profit || 0).toLocaleString()}</p>
          </div>
          <div className="bg-orange-50 rounded-xl p-4 text-center">
            <p className="text-xs text-orange-600 font-medium">Inventory Value</p>
            <p className="text-lg font-bold text-orange-800">Le {Number(stats.inventory_value || 0).toLocaleString()}</p>
          </div>
        </div>
      )}

      {/* Profit by Crop */}
      {profitByCrop.length > 0 && (
        <div className="bg-white rounded-xl shadow p-4 mb-6">
          <h3 className="font-bold text-gray-800 mb-3">📈 Profit by Crop</h3>
          <div className="grid grid-cols-3 gap-4">
            {profitByCrop.map((crop: any) => (
              <div key={crop.crop_type} className="bg-gray-50 rounded-lg p-3">
                <p className="font-semibold text-gray-800">{crop.crop_type}</p>
                <p className="text-green-600 font-bold">Le {Number(crop.total_profit).toLocaleString()}</p>
                <p className="text-xs text-gray-500">{crop.trades} trades | {Number(crop.avg_margin || 0).toFixed(1)}% avg margin</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stock Table */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center">
          <div>
            <h3 className="font-bold text-gray-800">📦 Company Inventory</h3>
            <p className="text-xs text-gray-500">{stock.length} items</p>
          </div>
          <div className="flex gap-2">
            <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full">{stats?.in_stock_count || 0} In Stock</span>
            <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">{stats?.sold_count || 0} Sold</span>
          </div>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold">Crop</th>
              <th className="px-4 py-3 font-semibold">Weight</th>
              <th className="px-4 py-3 font-semibold">Buy Price</th>
              <th className="px-4 py-3 font-semibold">Total Cost</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Sell Price</th>
              <th className="px-4 py-3 font-semibold">Profit</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {stock.map((item) => (
              <tr key={item.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{item.crop_type} {item.variety || ''}</td>
                <td className="px-4 py-3">{Number(item.net_weight_kg).toFixed(1)} kg</td>
                <td className="px-4 py-3">Le {Number(item.purchase_price_per_kg).toLocaleString()}</td>
                <td className="px-4 py-3">Le {Number(item.total_purchase_cost).toLocaleString()}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    item.status === 'in_stock' ? 'bg-blue-100 text-blue-700' : 
                    item.status === 'sold' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                  }`}>
                    {item.status === 'in_stock' ? 'In Stock' : item.status === 'sold' ? 'SOLD' : 'Reserved'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {item.selling_price_per_kg ? `Le ${Number(item.selling_price_per_kg).toLocaleString()}` : '-'}
                </td>
                <td className="px-4 py-3 font-bold">
                  {item.profit_loss !== null && item.profit_loss !== undefined ? (
                    <span className={Number(item.profit_loss) >= 0 ? 'text-green-600' : 'text-red-600'}>
                      Le {Number(item.profit_loss).toLocaleString()}
                    </span>
                  ) : '-'}
                </td>
                <td className="px-4 py-3">
                  {item.status === 'in_stock' && (
                    <button
                      onClick={() => openSellModal(item)}
                      className="bg-green-600 text-white text-xs px-3 py-1 rounded-lg hover:bg-green-700 transition"
                    >
                      Sell Now
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {stock.length === 0 && (
          <div className="text-center p-12 text-gray-500">
            No stock yet. Purchase crop from farmers to start trading!
          </div>
        )}
      </div>

      {/* Sell Modal */}
      {sellModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="font-bold text-lg mb-2">Sell {sellModal.crop_type}</h3>
            <p className="text-sm text-gray-500 mb-4">
              {Number(sellModal.net_weight_kg).toFixed(1)} kg | Bought at Le {Number(sellModal.purchase_price_per_kg).toLocaleString()}/kg
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Buyer</label>
                <select 
                  value={selectedBuyer} 
                  onChange={e => setSelectedBuyer(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg"
                >
                  {buyers.map((b: any) => (
                    <option key={b.id} value={b.id}>{b.company_name} ({b.buyer_type})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price per kg (Le)</label>
                <input 
                  type="number" 
                  value={sellPrice}
                  onChange={e => setSellPrice(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg" 
                />
                <p className="text-xs text-gray-500 mt-1">
                  Suggested: Le {Math.ceil(Number(sellModal.purchase_price_per_kg) * 1.2).toLocaleString()} (20% margin)
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3 mt-2">
                <p className="text-sm text-gray-600">
                  Projected Profit: <span className="font-bold text-green-600">
                    Le {(Number(sellPrice) - Number(sellModal.purchase_price_per_kg)) * Number(sellModal.net_weight_kg) > 0 ? 
                      ((Number(sellPrice) - Number(sellModal.purchase_price_per_kg)) * Number(sellModal.net_weight_kg)).toLocaleString() : 
                      '0'}
                  </span>
                </p>
              </div>
              <div className="flex gap-3 mt-4">
                <button 
                  onClick={handleSell}
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition font-semibold"
                >
                  Confirm Sale
                </button>
                <button 
                  onClick={() => setSellModal(null)}
                  className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
