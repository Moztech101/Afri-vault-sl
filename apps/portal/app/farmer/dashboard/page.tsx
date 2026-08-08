"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function FarmerDashboard() {
  const router = useRouter();
  const [farmer, setFarmer] = useState<any>(null);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [balance, setBalance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("farmerToken");
    if (!token) {
      router.push("/farmer/login");
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const headers = { Authorization: `Bearer ${token}` };

        const [meRes, receiptsRes, balanceRes] = await Promise.all([
          fetch(`${API_URL}/farmers/me`, { headers }),
          fetch(`${API_URL}/farmers/me/receipts`, { headers }),
          fetch(`${API_URL}/farmers/me/balance`, { headers }),
        ]);

        if (!meRes.ok) {
          if (meRes.status === 401) {
            localStorage.removeItem("farmerToken");
            router.push("/farmer/login");
            return;
          }
          throw new Error("Failed to load profile");
        }

        const meData = await meRes.json();
        const receiptsData = await receiptsRes.json().catch(() => []);
        const balanceData = await balanceRes.json().catch(() => ({}));

        setFarmer(meData);
        setReceipts(Array.isArray(receiptsData) ? receiptsData : []);
        setBalance(balanceData || {});
      } catch (err: any) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("farmerToken");
    router.push("/farmer/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-green-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Error</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={handleLogout}
            className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (!farmer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Session Expired</h2>
          <p className="text-gray-600 mb-6">Please log in again.</p>
          <button
            onClick={handleLogout}
            className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-green-600 text-white p-6">
        <div className="max-w-2xl mx-auto">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-2xl font-bold">🌾 AgriVault SL</h1>
            <button onClick={handleLogout} className="text-sm bg-white/20 px-4 py-2 rounded-lg hover:bg-white/30 transition">
              Logout
            </button>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center text-2xl">
              👨‍🌾
            </div>
            <div>
              <h2 className="text-xl font-bold">{farmer.firstName} {farmer.lastName}</h2>
              <p className="text-green-100">{farmer.village}, {farmer.district}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="max-w-2xl mx-auto p-4 -mt-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl shadow p-4">
            <p className="text-gray-500 text-sm">Total Stock</p>
            <p className="text-2xl font-bold text-green-600">{balance?.total_stock_kg || 0} kg</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4">
            <p className="text-gray-500 text-sm">Total Value</p>
            <p className="text-2xl font-bold text-green-600">Le {balance?.total_value || 0}</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4">
            <p className="text-gray-500 text-sm">Receipts</p>
            <p className="text-2xl font-bold text-green-600">{balance?.total_receipts || 0}</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4">
            <p className="text-gray-500 text-sm">Balance</p>
            <p className="text-2xl font-bold text-green-600">Le {balance?.total_balance || 0}</p>
          </div>
        </div>
      </div>

      {/* Receipts */}
      <div className="max-w-2xl mx-auto p-4">
        <h3 className="text-lg font-bold text-gray-800 mb-4">📋 My Receipts</h3>
        {receipts.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-8 text-center">
            <p className="text-gray-500">No receipts yet. Visit a warehouse to deposit stock.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {receipts.map((receipt: any) => (
              <div key={receipt.id} className="bg-white rounded-xl shadow p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-semibold text-gray-800">{receipt.warehouse_name || "Warehouse"}</p>
                    <p className="text-sm text-gray-500">{new Date(receipt.created_at).toLocaleDateString()}</p>
                  </div>
                  <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                    {receipt.net_weight_kg} kg
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Value: Le {receipt.gross_value}</span>
                  <span className="text-gray-600">Paid: Le {receipt.advance_amount}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
