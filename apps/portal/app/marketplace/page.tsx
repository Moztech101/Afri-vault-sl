"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function MarketplacePage() {
  const [stock, setStock] = useState<any[]>([]);
  const [priceChanges, setPriceChanges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCrop, setSelectedCrop] = useState<any>(null);
  const [buyer, setBuyer] = useState<any>(null);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [quantity, setQuantity] = useState("");
  const [purchaseLoading, setPurchaseLoading] = useState(false);
  const [purchaseStatus, setPurchaseStatus] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem("agri_buyer");
    if (stored) setBuyer(JSON.parse(stored));
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [stockRes, changesRes] = await Promise.all([
        fetch(`${API_URL}/company-stock/in-stock`),
        fetch(`${API_URL}/price-history/changes`),
      ]);
      setStock(Array.isArray(await stockRes.json()) ? await stockRes.json() : []);
      setPriceChanges(Array.isArray(await changesRes.json()) ? await changesRes.json() : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getPriceChange = (cropType: string) => {
    return priceChanges.find(p => p.crop_type === cropType);
  };

  const getCommission = (price: number) => {
    const COMMISSION_PERCENT = 5;
    const commission = price * (COMMISSION_PERCENT / 100);
    return { percent: COMMISSION_PERCENT, amount: commission, total: price + commission };
  };

  const handleBuyClick = (crop: any) => {
    if (!buyer) {
      setShowLoginPrompt(true);
      return;
    }
    setSelectedCrop(crop);
    setQuantity("");
    setPurchaseStatus("");
  };

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyer || !selectedCrop) return;

    const qty = Number(quantity);
    if (!qty || qty <= 0 || qty > Number(selectedCrop.net_weight_kg)) {
      setPurchaseStatus("❌ Invalid quantity");
      return;
    }

    setPurchaseLoading(true);
    const pricePerKg = Number(selectedCrop.purchase_price_per_kg) * 1.2;
    const { percent } = getCommission(pricePerKg);

    try {
      const res = await fetch(`${API_URL}/buyer-purchases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerAccountId: buyer.id,
          stockId: selectedCrop.id,
          cropType: selectedCrop.crop_type,
          variety: selectedCrop.variety,
          quantityKg: qty,
          pricePerKg: pricePerKg,
          commissionPercent: percent,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setPurchaseStatus(`✅ Purchase confirmed! Receipt: ${data.receipt_number}`);
        setTimeout(() => {
          setSelectedCrop(null);
          fetchData();
        }, 2000);
      } else {
        setPurchaseStatus("❌ Purchase failed. Try again.");
      }
    } catch (e) {
      setPurchaseStatus("❌ Network error");
    } finally {
      setPurchaseLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-green-700 text-white py-4 px-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Link href="/" className="text-2xl">🌾</Link>
            <span className="font-bold text-lg">AgriVault Marketplace</span>
          </div>
          <div className="flex gap-4 text-sm items-center">
            <Link href="/" className="hover:text-green-200">Home</Link>
            {buyer ? (
              <>
                <span className="text-green-200">👤 {buyer.companyName}</span>
                <Link href="/buyer/dashboard" className="bg-green-600 px-3 py-1 rounded-lg">Dashboard</Link>
                <button onClick={() => { localStorage.removeItem("agri_buyer"); localStorage.removeItem("agri_buyer_token"); setBuyer(null); }}
                  className="text-green-200 hover:text-white">Logout</button>
              </>
            ) : (
              <>
                <Link href="/buyer/login" className="hover:text-green-200">Buyer Login</Link>
                <Link href="/buyer/register" className="bg-white text-green-700 px-3 py-1 rounded-lg font-medium">Register</Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">🏪 Available Crops for Sale</h1>
            <p className="text-gray-500">Verified, graded, and warehouse-stored produce from Sierra Leone farmers.</p>
          </div>
          {buyer && (
            <Link href="/buyer/dashboard" className="text-sm text-blue-600 hover:underline">
              View your purchases →
            </Link>
          )}
        </div>

        {priceChanges.length > 0 && (
          <div className="bg-white rounded-xl shadow p-4 mb-6 overflow-x-auto">
            <div className="flex gap-6 text-sm">
              {priceChanges.map((p) => (
                <div key={p.crop_type} className="flex items-center gap-2 whitespace-nowrap">
                  <span className="font-medium text-gray-700">{p.crop_type}:</span>
                  <span className="font-bold">Le {Number(p.current_price).toLocaleString()}</span>
                  <span className={`text-xs font-bold ${Number(p.change_percent) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {Number(p.change_percent) >= 0 ? '▲' : '▼'} {Math.abs(Number(p.change_percent)).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>
        ) : stock.length === 0 ? (
          <div className="text-center p-12 bg-white rounded-xl shadow">
            <p className="text-gray-500">No crops currently available. Check back soon!</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stock.map((item) => {
              const pricePerKg = Number(item.purchase_price_per_kg) * 1.2;
              const { percent, amount, total } = getCommission(pricePerKg);
              const priceChange = getPriceChange(item.crop_type);

              return (
                <div key={item.id} className="bg-white rounded-xl shadow p-5 hover:shadow-lg transition">
                  <div className="flex justify-between items-start mb-3">
                    <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium">
                      {item.crop_type}
                    </span>
                    <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full">
                      {Number(item.net_weight_kg).toFixed(0)} kg
                    </span>
                  </div>
                  <h3 className="font-bold text-gray-800 text-lg mb-1">{item.crop_type} {item.variety || ''}</h3>
                  <p className="text-sm text-gray-500 mb-3">Warehouse stored • Quality graded</p>

                  {priceChange && (
                    <div className={`text-xs mb-3 inline-flex items-center gap-1 px-2 py-1 rounded-full ${Number(priceChange.change_percent) >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                      {Number(priceChange.change_percent) >= 0 ? '📈' : '📉'} 
                      {Math.abs(Number(priceChange.change_percent)).toFixed(1)}% vs last period
                    </div>
                  )}

                  <div className="space-y-1 text-sm mb-4 bg-gray-50 p-3 rounded-lg">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Base Price:</span>
                      <span className="font-medium">Le {pricePerKg.toLocaleString()}/kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Commission ({percent}%):</span>
                      <span className="font-medium text-orange-600">+ Le {amount.toLocaleString()}/kg</span>
                    </div>
                    <div className="flex justify-between border-t pt-1 mt-1">
                      <span className="font-bold text-gray-700">You Pay:</span>
                      <span className="font-bold text-green-700">Le {total.toLocaleString()}/kg</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleBuyClick(item)}
                    className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition font-medium"
                  >
                    {buyer ? "Buy Now" : "Login to Buy"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showLoginPrompt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm text-center">
            <div className="text-4xl mb-3">🔒</div>
            <h3 className="font-bold text-lg mb-2">Buyer Account Required</h3>
            <p className="text-gray-500 text-sm mb-4">Register or sign in to purchase crops and track your transactions.</p>
            <div className="space-y-2">
              <Link href="/buyer/register" className="block w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700">
                Create Buyer Account
              </Link>
              <Link href="/buyer/login" className="block w-full bg-gray-200 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-300">
                Sign In
              </Link>
              <button onClick={() => setShowLoginPrompt(false)} className="text-sm text-gray-400 hover:underline">
                Continue browsing
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedCrop && buyer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h3 className="font-bold text-lg mb-1">Confirm Purchase</h3>
            <p className="text-sm text-gray-500 mb-4">
              {selectedCrop.crop_type} {selectedCrop.variety || ''} • Available: {Number(selectedCrop.net_weight_kg).toFixed(0)} kg
            </p>

            {purchaseStatus && (
              <div className={`mb-4 p-3 rounded-lg text-sm ${purchaseStatus.startsWith("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                {purchaseStatus}
              </div>
            )}

            <form onSubmit={handlePurchase} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantity (kg) *</label>
                <input type="number" required min="1" max={Number(selectedCrop.net_weight_kg)}
                  value={quantity} onChange={e => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. 500" />
                <p className="text-xs text-gray-400 mt-1">Max: {Number(selectedCrop.net_weight_kg).toFixed(0)} kg</p>
              </div>

              {quantity && Number(quantity) > 0 && (
                <div className="bg-gray-50 p-3 rounded-lg space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Base ({(Number(selectedCrop.purchase_price_per_kg) * 1.2).toLocaleString()} × {quantity} kg):</span>
                    <span>Le {(Number(selectedCrop.purchase_price_per_kg) * 1.2 * Number(quantity)).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Commission (5%):</span>
                    <span className="text-orange-600">+ Le {(Number(selectedCrop.purchase_price_per_kg) * 1.2 * Number(quantity) * 0.05).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-t pt-1 font-bold text-gray-800">
                    <span>Total to Pay:</span>
                    <span className="text-green-700">Le {(Number(selectedCrop.purchase_price_per_kg) * 1.2 * Number(quantity) * 1.05).toLocaleString()}</span>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button type="submit" disabled={purchaseLoading}
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-medium disabled:opacity-50">
                  {purchaseLoading ? "Processing..." : "Confirm Purchase"}
                </button>
                <button type="button" onClick={() => setSelectedCrop(null)}
                  className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
