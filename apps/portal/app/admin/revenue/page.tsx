"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function RevenuePage() {
  const [revenueData, setRevenueData] = useState<any>(null);
  const [buyerStats, setBuyerStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [dashboardRes, buyerRes] = await Promise.all([
        fetch(`${API_URL}/dashboard/stats`),
        fetch(`${API_URL}/buyer-purchases/stats`),
      ]);
      setRevenueData(await dashboardRes.json());
      setBuyerStats(await buyerRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  const totalRevenue = 
    (Number(revenueData?.storageFees?.total || 0)) +
    (Number(revenueData?.trading?.profit || 0)) +
    (Number(revenueData?.financing?.markup || 0)) +
    (Number(buyerStats?.total_commission || 0));

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">💰 Revenue Dashboard</h1>
      <p className="text-gray-500 mb-6">All income streams across your AgriVault operations</p>

      {/* Total Revenue Hero */}
      <div className="bg-gradient-to-r from-green-600 to-green-800 rounded-xl shadow-lg p-6 mb-6 text-white">
        <p className="text-green-100 text-sm font-medium">Total Revenue to Date</p>
        <p className="text-4xl font-bold">Le {totalRevenue.toLocaleString()}</p>
        <p className="text-green-200 text-xs mt-1">Across all business lines</p>
      </div>

      {/* Revenue Stream Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
        {/* Storage Fees */}
        <div className="bg-white rounded-xl shadow p-4">
          <p className="text-xs text-gray-500 font-medium">Storage Fees</p>
          <p className="text-xl font-bold text-gray-800">Le {Number(revenueData?.storageFees?.total || 0).toLocaleString()}</p>
          <p className="text-xs text-gray-400">{revenueData?.storageFees?.receipts || 0} receipts</p>
        </div>

        {/* Trading Profit */}
        <div className="bg-white rounded-xl shadow p-4">
          <p className="text-xs text-gray-500 font-medium">Trading Profit</p>
          <p className="text-xl font-bold text-blue-700">Le {Number(revenueData?.trading?.profit || 0).toLocaleString()}</p>
          <p className="text-xs text-gray-400">{revenueData?.trading?.sales || 0} sales</p>
        </div>

        {/* Input Financing */}
        <div className="bg-white rounded-xl shadow p-4">
          <p className="text-xs text-gray-500 font-medium">Input Financing</p>
          <p className="text-xl font-bold text-orange-700">Le {Number(revenueData?.financing?.markup || 0).toLocaleString()}</p>
          <p className="text-xs text-gray-400">{revenueData?.financing?.loans || 0} loans</p>
        </div>

        {/* Commission Revenue */}
        <div className="bg-white rounded-xl shadow p-4">
          <p className="text-xs text-gray-500 font-medium">Buyer Commission</p>
          <p className="text-xl font-bold text-purple-700">Le {Number(buyerStats?.total_commission || 0).toLocaleString()}</p>
          <p className="text-xs text-gray-400">{buyerStats?.total_transactions || 0} transactions</p>
        </div>

        {/* Inventory Value */}
        <div className="bg-white rounded-xl shadow p-4">
          <p className="text-xs text-gray-500 font-medium">Inventory Value</p>
          <p className="text-xl font-bold text-green-700">Le {Number(revenueData?.inventory?.value || 0).toLocaleString()}</p>
          <p className="text-xs text-gray-400">{revenueData?.inventory?.kg || 0} kg stored</p>
        </div>
      </div>

      {/* Buyer Marketplace Revenue Detail */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h3 className="font-bold text-gray-800 mb-4">🛒 Buyer Marketplace Revenue</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-700">Le {Number(buyerStats?.total_sales || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">Total Sales Volume</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-700">Le {Number(buyerStats?.total_commission || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">Commission Earned (5%)</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-700">{buyerStats?.total_transactions || 0}</p>
            <p className="text-xs text-gray-500">Transactions</p>
          </div>
        </div>
      </div>

      {/* Storage Fees Detail */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h3 className="font-bold text-gray-800 mb-4">🏭 Storage Fees</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-800">Le {Number(revenueData?.storageFees?.total || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">Total Collected</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-800">Le {Number(revenueData?.storageFees?.outstanding || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">Outstanding</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-800">{revenueData?.storageFees?.receipts || 0}</p>
            <p className="text-xs text-gray-500">Active Receipts</p>
          </div>
        </div>
      </div>

      {/* Trading Detail */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h3 className="font-bold text-gray-800 mb-4">💹 Trading Operations</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-700">Le {Number(revenueData?.trading?.profit || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">Net Profit</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-800">Le {Number(revenueData?.trading?.revenue || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">Total Revenue</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-800">Le {Number(revenueData?.trading?.cost || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">Total Cost</p>
          </div>
        </div>
      </div>

      {/* Input Financing Detail */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h3 className="font-bold text-gray-800 mb-4">🌱 Input Financing</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-700">Le {Number(revenueData?.financing?.totalDisbursed || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">Total Disbursed</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-700">Le {Number(revenueData?.financing?.repaid || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">Total Repaid</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-700">Le {Number(revenueData?.financing?.markup || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">Markup Earned</p>
          </div>
        </div>
      </div>

      {/* Summary Table */}
      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="font-bold text-gray-800 mb-4">📊 Revenue Breakdown</h3>
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold">Revenue Stream</th>
              <th className="px-4 py-3 font-semibold">Amount</th>
              <th className="px-4 py-3 font-semibold">% of Total</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t">
              <td className="px-4 py-3">🏭 Storage Fees</td>
              <td className="px-4 py-3 font-bold">Le {Number(revenueData?.storageFees?.total || 0).toLocaleString()}</td>
              <td className="px-4 py-3">{totalRevenue > 0 ? ((Number(revenueData?.storageFees?.total || 0) / totalRevenue) * 100).toFixed(1) : 0}%</td>
              <td className="px-4 py-3"><span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">Active</span></td>
            </tr>
            <tr className="border-t">
              <td className="px-4 py-3">💹 Trading Profit</td>
              <td className="px-4 py-3 font-bold">Le {Number(revenueData?.trading?.profit || 0).toLocaleString()}</td>
              <td className="px-4 py-3">{totalRevenue > 0 ? ((Number(revenueData?.trading?.profit || 0) / totalRevenue) * 100).toFixed(1) : 0}%</td>
              <td className="px-4 py-3"><span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">Active</span></td>
            </tr>
            <tr className="border-t">
              <td className="px-4 py-3">🌱 Input Financing Markup</td>
              <td className="px-4 py-3 font-bold">Le {Number(revenueData?.financing?.markup || 0).toLocaleString()}</td>
              <td className="px-4 py-3">{totalRevenue > 0 ? ((Number(revenueData?.financing?.markup || 0) / totalRevenue) * 100).toFixed(1) : 0}%</td>
              <td className="px-4 py-3"><span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">Active</span></td>
            </tr>
            <tr className="border-t">
              <td className="px-4 py-3">🛒 Buyer Commission (5%)</td>
              <td className="px-4 py-3 font-bold">Le {Number(buyerStats?.total_commission || 0).toLocaleString()}</td>
              <td className="px-4 py-3">{totalRevenue > 0 ? ((Number(buyerStats?.total_commission || 0) / totalRevenue) * 100).toFixed(1) : 0}%</td>
              <td className="px-4 py-3"><span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">Active</span></td>
            </tr>
            <tr className="border-t bg-green-50">
              <td className="px-4 py-3 font-bold">TOTAL</td>
              <td className="px-4 py-3 font-bold text-green-700">Le {totalRevenue.toLocaleString()}</td>
              <td className="px-4 py-3 font-bold">100%</td>
              <td className="px-4 py-3"></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
