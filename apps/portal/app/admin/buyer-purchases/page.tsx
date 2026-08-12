"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function BuyerPurchasesPage() {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [commissionByCrop, setCommissionByCrop] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [purchasesRes, statsRes, commissionRes] = await Promise.all([
        fetch(`${API_URL}/buyer-purchases`),
        fetch(`${API_URL}/buyer-purchases/stats`),
        fetch(`${API_URL}/buyer-purchases/commission-by-crop`),
      ]);
      setPurchases(Array.isArray(await purchasesRes.json()) ? await purchasesRes.json() : []);
      setStats(await statsRes.json());
      setCommissionByCrop(Array.isArray(await commissionRes.json()) ? await commissionRes.json() : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">💰 Buyer Purchases & Commission</h1>
      <p className="text-gray-500 mb-6">Track all marketplace transactions and commission revenue</p>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 rounded-xl p-4 text-center">
            <p className="text-xs text-blue-600 font-medium">Total Sales</p>
            <p className="text-xl font-bold text-blue-800">Le {Number(stats.total_sales).toLocaleString()}</p>
          </div>
          <div className="bg-green-50 rounded-xl p-4 text-center">
            <p className="text-xs text-green-600 font-medium">Commission Earned</p>
            <p className="text-xl font-bold text-green-800">Le {Number(stats.total_commission).toLocaleString()}</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-4 text-center">
            <p className="text-xs text-purple-600 font-medium">Total Revenue</p>
            <p className="text-xl font-bold text-purple-800">Le {Number(stats.total_revenue).toLocaleString()}</p>
          </div>
          <div className="bg-orange-50 rounded-xl p-4 text-center">
            <p className="text-xs text-orange-600 font-medium">Transactions</p>
            <p className="text-xl font-bold text-orange-800">{stats.total_transactions}</p>
          </div>
        </div>
      )}

      {commissionByCrop.length > 0 && (
        <div className="bg-white rounded-xl shadow p-4 mb-6">
          <h3 className="font-bold text-gray-800 mb-3">📊 Commission by Crop</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {commissionByCrop.map((c) => (
              <div key={c.crop_type} className="bg-gray-50 rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">{c.crop_type}</p>
                <p className="text-lg font-bold text-green-700">Le {Number(c.total_commission).toLocaleString()}</p>
                <p className="text-xs text-gray-400">{c.transactions} sales •
