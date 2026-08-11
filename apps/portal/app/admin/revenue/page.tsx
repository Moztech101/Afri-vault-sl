"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function RevenueDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/dashboard/stats`)
      .then(r => r.json())
      .then(data => { setStats(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  if (!stats) return <div className="text-center p-12 text-gray-500">Failed to load dashboard</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">💰 Revenue Dashboard</h1>
      <p className="text-gray-500 mb-6">Your business at a glance — all revenue streams</p>

      {/* TOTAL REVENUE CARD */}
      <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-2xl p-6 mb-6 text-white">
        <p className="text-green-200 text-sm font-medium">TOTAL REVENUE TO DATE</p>
        <p className="text-4xl font-bold">Le {stats.totalRevenue?.toLocaleString()}</p>
        <div className="flex gap-6 mt-4 text-sm">
          <span>👨‍🌾 {stats.farmers?.total} Farmers</span>
          <span>📋 {stats.receipts?.total} Receipts</span>
          <span>📦 Le {stats.inventory?.value?.toLocaleString()} Inventory</span>
        </div>
      </div>

      {/* REVENUE STREAMS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow p-4">
          <p className="text-xs text-gray-500 font-medium">Storage Fees Collected</p>
          <p className="text-xl font-bold text-blue-600">Le {stats.storageFees?.collected?.toLocaleString()}</p>
          <p className="text-xs text-gray-400">of Le {stats.storageFees?.total?.toLocaleString()} generated</p>
        </div>
        <div className="bg-white rounded-xl shadow p-4">
          <p className="text-xs text-gray-500 font-medium">Trading Profit</p>
          <p className="text-xl font-bold text-green-600">Le {stats.trading?.profit?.toLocaleString()}</p>
          <p className="text-xs text-gray-400">{stats.trading?.soldCount || 0} trades completed</p>
        </div>
        <div className="bg-white rounded-xl shadow p-4">
          <p className="text-xs text-gray-500 font-medium">Financing Repaid</p>
          <p className="text-xl font-bold text-purple-600">Le {stats.financing?.repaid?.toLocaleString()}</p>
          <p className="text-xs text-gray-400">of Le {stats.financing?.invested?.toLocaleString()} issued</p>
        </div>
        <div className="bg-white rounded-xl shadow p-4">
          <p className="text-xs text-gray-500 font-medium">Payments to Farmers</p>
          <p className="text-xl font-bold text-orange-600">Le {stats.payments?.total?.toLocaleString()}</p>
          <p className="text-xs text-gray-400">total paid out</p>
        </div>
      </div>

      {/* INVENTORY VALUE */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h3 className="font-bold text-gray-800 mb-4">📦 Current Inventory Value</h3>
        <div className="flex items-center gap-4">
          <div className="text-3xl font-bold text-blue-600">Le {stats.inventory?.value?.toLocaleString()}</div>
          <div className="text-sm text-gray-500">{stats.inventory?.items} items in warehouse<br/>ready to sell or use as collateral</div>
        </div>
      </div>

      {/* RECEIPTS VALUE */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h3 className="font-bold text-gray-800 mb-4">📋 Total Crop Value Under Management</h3>
        <div className="flex items-center gap-4">
          <div className="text-3xl font-bold text-green-600">Le {stats.receipts?.value?.toLocaleString()}</div>
          <div className="text-sm text-gray-500">from {stats.receipts?.total} warehouse receipts<br/>farmers trust us with their crops</div>
        </div>
      </div>

      {/* FARMER GROWTH */}
      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="font-bold text-gray-800 mb-4">👨‍🌾 Farmer Network</h3>
        <div className="flex items-center gap-4">
          <div className="text-3xl font-bold text-green-600">{stats.farmers?.total}</div>
          <div className="text-sm text-gray-500">registered farmers<br/>growing every day</div>
        </div>
      </div>
    </div>
  );
}
