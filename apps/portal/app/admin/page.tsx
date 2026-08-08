"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>({});
  const [farmersCount, setFarmersCount] = useState(0);
  const [receiptsCount, setReceiptsCount] = useState(0);
  const [warehousesCount, setWarehousesCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [receiptsRes, farmersRes, warehousesRes] = await Promise.all([
          fetch(`${API_URL}/intake-receipts/stats`),
          fetch(`${API_URL}/farmers`),
          fetch(`${API_URL}/warehouses`),
        ]);

        const receiptsData = await receiptsRes.json().catch(() => ({}));
        const farmersData = await farmersRes.json().catch(() => []);
        const warehousesData = await warehousesRes.json().catch(() => []);

        setStats(receiptsData);
        setFarmersCount(farmersData.length || 0);
        setReceiptsCount(receiptsData.total_receipts || 0);
        setWarehousesCount(warehousesData.length || 0);
      } catch (err) {
        console.error("Failed to load stats", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const cards = [
    { label: "Total Farmers", value: farmersCount, icon: "👨‍🌾", color: "bg-blue-500" },
    { label: "Total Receipts", value: receiptsCount, icon: "📋", color: "bg-green-500" },
    { label: "Total Stock (kg)", value: stats.total_stock_kg || 0, icon: "⚖️", color: "bg-yellow-500" },
    { label: "Total Value (Le)", value: stats.total_value || 0, icon: "💰", color: "bg-purple-500" },
    { label: "Total Paid (Le)", value: stats.total_paid || 0, icon: "💵", color: "bg-red-500" },
    { label: "Total Balance (Le)", value: stats.total_balance || 0, icon: "🏦", color: "bg-indigo-500" },
    { label: "Warehouses", value: warehousesCount, icon: "🏭", color: "bg-orange-500" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Dashboard Overview</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow p-6">
            <div className={`${card.color} w-12 h-12 rounded-lg flex items-center justify-center text-2xl mb-4`}>
              {card.icon}
            </div>
            <p className="text-gray-500 text-sm">{card.label}</p>
            <p className="text-2xl font-bold text-gray-800">{card.value.toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
