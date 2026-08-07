'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFarmerAuth } from '@/components/FarmerAuthProvider';
import { getFarmerReceipts, getFarmerBalance, getFarmerToken } from '@/lib/farmer-auth';

export default function FarmerDashboardPage() {
  const { farmer, loading: authLoading, logout } = useFarmerAuth();
  const [receipts, setReceipts] = useState<any[]>([]);
  const [balance, setBalance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !farmer) {
      router.push('/farmer/login');
      return;
    }
    if (farmer) {
      loadData();
    }
  }, [farmer, authLoading]);

  async function loadData() {
    const token = getFarmerToken();
    if (!token) return;
    try {
      const [r, b] = await Promise.all([
        getFarmerReceipts(token),
        getFarmerBalance(token),
      ]);
      setReceipts(r);
      setBalance(b);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-green-600 text-lg">Loading...</div></div>;
  }

  if (!farmer) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-700 text-white px-6 py-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Hello, {farmer.firstName}!</h1>
            <p className="text-green-100 text-sm mt-1">{farmer.village}, {farmer.district}</p>
          </div>
          <button onClick={logout} className="px-4 py-2 bg-white/20 rounded-lg text-sm hover:bg-white/30 transition-colors">
            Logout
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Balance Cards */}
        {balance && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="Total Stock" value={`${parseFloat(balance.total_stock_kg).toLocaleString()} kg`} icon="⚖️" color="green" />
            <StatCard title="Total Value" value={`Le ${parseFloat(balance.total_value).toLocaleString()}`} icon="💰" color="blue" />
            <StatCard title="Paid Out" value={`Le ${parseFloat(balance.total_paid).toLocaleString()}`} icon="💸" color="orange" />
            <StatCard title="Balance" value={`Le ${parseFloat(balance.total_balance).toLocaleString()}`} icon="🏦" color="purple" />
          </div>
        )}

        {/* Receipts Timeline */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">My Intake Receipts</h2>
            <p className="text-sm text-gray-500">Track every delivery and payment</p>
          </div>

          {receipts.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-4xl mb-2">📋</div>
              <p className="text-gray-500">No receipts yet. Your first delivery will appear here.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {receipts.map((r: any) => (
                <div key={r.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">{r.receipt_number || `Receipt #${r.id?.slice(-6)}`}</div>
                      <div className="text-sm text-gray-500 mt-1">
                        {r.warehouse_name} • {new Date(r.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-gray-900">{r.net_weight_kg} kg</div>
                      <div className="text-sm text-gray-500">Grade {r.grade_name}</div>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-4 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      r.status === 'STORED' ? 'bg-green-100 text-green-700' :
                      r.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {r.status}
                    </span>
                    <span className="text-gray-500">Value: Le {parseFloat(r.gross_value || 0).toLocaleString()}</span>
                    <span className="text-gray-500">Paid: Le {parseFloat(r.advance_amount || 0).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* How It Works */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">How Your Stock Flows</h2>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <FlowStep icon="🚜" label="You Deliver" />
            <Arrow />
            <FlowStep icon="⚖️" label="Weighed & Graded" />
            <Arrow />
            <FlowStep icon="🏭" label="Stored" />
            <Arrow />
            <FlowStep icon="🛒" label="Sold" />
            <Arrow />
            <FlowStep icon="💰" label="You Get Paid" />
          </div>
          <p className="text-sm text-gray-500 mt-4">
            Your stock is safely stored until a buyer is found. You receive payment based on the grade and market price.
          </p>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string; value: string; icon: string; color: string }) {
  const colors: Record<string, string> = {
    green: 'border-green-400 bg-green-50',
    blue: 'border-blue-400 bg-blue-50',
    orange: 'border-orange-400 bg-orange-50',
    purple: 'border-purple-400 bg-purple-50',
  };
  return (
    <div className={`bg-white rounded-xl p-4 border-l-4 ${colors[color]} shadow-sm`}>
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-lg font-bold text-gray-900">{value}</div>
      <div className="text-xs text-gray-500">{title}</div>
    </div>
  );
}

function FlowStep({ icon, label }: { icon: string; label: string }) {
  return (
    <div className="flex flex-col items-center bg-gray-50 rounded-lg px-4 py-3 min-w-[80px]">
      <span className="text-xl">{icon}</span>
      <span className="text-xs font-medium text-gray-700 mt-1">{label}</span>
    </div>
  );
}

function Arrow() {
  return <span className="text-gray-400 text-lg">→</span>;
}
