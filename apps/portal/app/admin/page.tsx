"use client";

import { useState, useEffect } from "react";
import { fetchAdminStats, fetchIntake, fetchWarehouses } from "@/lib/api";

export default function AdminPage() {
  const [stats, setStats] = useState<any>(null);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchAdminStats(), fetchIntake(), fetchWarehouses()]).then(([s, r, w]) => {
      setStats(s);
      setReceipts(r);
      setWarehouses(w);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="text-center py-20 text-gray-500">Loading admin panel...</div>;

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-2">Admin Panel</h2>
      <p className="text-gray-500 mb-6">Manage warehouses, monitor intake, and oversee operations.</p>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-emerald-500">
          <p className="text-sm text-gray-500">Total Farmers</p>
          <p className="text-3xl font-bold text-emerald-700">{stats?.totalFarmers || 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-blue-500">
          <p className="text-sm text-gray-500">Total Warehouses</p>
          <p className="text-3xl font-bold text-blue-700">{stats?.totalWarehouses || 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-amber-500">
          <p className="text-sm text-gray-500">Total Receipts</p>
          <p className="text-3xl font-bold text-amber-700">{stats?.totalReceipts || 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-purple-500">
          <p className="text-sm text-gray-500">Total Weight (kg)</p>
          <p className="text-3xl font-bold text-purple-700">{Number(stats?.totalWeightKg || 0).toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-amber-50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-amber-700">{stats?.pendingReceipts || 0}</p>
          <p className="text-sm text-amber-600">Pending</p>
        </div>
        <div className="bg-emerald-50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-emerald-700">{stats?.storedReceipts || 0}</p>
          <p className="text-sm text-emerald-600">Stored</p>
        </div>
        <div className="bg-blue-50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-blue-700">{stats?.dispatchedReceipts || 0}</p>
          <p className="text-sm text-blue-600">Dispatched</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden mb-8">
        <h3 className="text-lg font-semibold p-6 pb-0">All Intake Receipts</h3>
        <div className="overflow-x-auto p-6">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-3">Receipt #</th>
                <th className="text-left p-3">Crop</th>
                <th className="text-left p-3">Grade</th>
                <th className="text-right p-3">Net Wt</th>
                <th className="text-right p-3">Value</th>
                <th className="text-left p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {receipts.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-gray-500">No receipts found.</td></tr>
              ) : (
                receipts.map((r: any) => (
                  <tr key={r.uuid || r.id} className="border-t hover:bg-gray-50">
                    <td className="p-3 font-mono text-xs">{r.receipt_number}</td>
                    <td className="p-3">{r.crop_type_code}</td>
                    <td className="p-3">{r.grade_name}</td>
                    <td className="p-3 text-right">{Number(r.net_weight_kg).toLocaleString()} kg</td>
                    <td className="p-3 text-right">SLL {Number(r.gross_value).toLocaleString()}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        r.status === 'STORED' ? 'bg-emerald-100 text-emerald-800' :
                        r.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                        r.status === 'DISPATCHED' ? 'bg-blue-100 text-blue-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Warehouse Network</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {warehouses.map((w: any) => {
            const pct = w.capacity_kg > 0 ? ((w.current_occupancy_kg || 0) / w.capacity_kg) * 100 : 0;
            return (
              <div key={w.id} className="border rounded-lg p-4">
                <div className="flex justify-between mb-2">
                  <span className="font-semibold">{w.warehouse_name}</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${w.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-800'}`}>
                    {w.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mb-2">{w.district} — {w.village}</p>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className={`h-2 rounded-full ${pct > 90 ? 'bg-red-500' : pct > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
                <p className="text-xs text-gray-500 mt-1">{(w.current_occupancy_kg || 0).toLocaleString()} / {Number(w.capacity_kg).toLocaleString()} kg</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
