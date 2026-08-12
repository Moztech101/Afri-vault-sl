"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getOfflineCounts, isOnline, syncAll } from "../../../lib/offline-sync";

export default function AgentDashboard() {
  const router = useRouter();
  const [counts, setCounts] = useState({ pending: 0, farmers: 0, receipts: 0 });
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);

  useEffect(() => {
    const agent = localStorage.getItem("agri_agent");
    if (!agent) {
      router.push("/agent/login");
      return;
    }
    refreshCounts();
    
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setOnline(navigator.onLine);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [router]);

  const refreshCounts = () => setCounts(getOfflineCounts());

  const handleSync = async () => {
    if (!online) return;
    setSyncing(true);
    const result = await syncAll();
    setSyncResult(result);
    refreshCounts();
    setSyncing(false);
    setTimeout(() => setSyncResult(null), 3000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-orange-600 text-white p-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <div>
            <h1 className="font-bold">Field Agent</h1>
            <p className="text-xs text-orange-200 flex items-center gap-1">
              {online ? "🟢 Online" : "🔴 Offline"}
            </p>
          </div>
          <button onClick={() => { localStorage.removeItem("agri_agent"); router.push("/"); }}
            className="text-xs bg-orange-700 px-3 py-1 rounded-lg">Logout</button>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        {/* Sync Status */}
        {counts.pending > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex justify-between items-center">
            <div>
              <p className="font-bold text-yellow-800 text-sm">{counts.pending} items to sync</p>
              <p className="text-xs text-yellow-600">Farmers & receipts saved offline</p>
            </div>
            <button onClick={handleSync} disabled={!online || syncing}
              className="bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50">
              {syncing ? "Syncing..." : "Sync Now"}
            </button>
          </div>
        )}

        {syncResult && (
          <div className="bg-green-50 text-green-700 p-3 rounded-xl text-sm text-center">
            ✅ {syncResult.success} synced, {syncResult.failed} failed
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Link href="/agent/register-farmer" className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition">
            <div className="text-3xl mb-2">👨‍🌾</div>
            <p className="font-bold text-sm text-gray-800">Register Farmer</p>
            <p className="text-xs text-gray-400">With photo ID</p>
          </Link>
          <Link href="/agent/create-receipt" className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition">
            <div className="text-3xl mb-2">📋</div>
            <p className="font-bold text-sm text-gray-800">Create Receipt</p>
            <p className="text-xs text-gray-400">Grade & weigh crops</p>
          </Link>
        </div>

        {/* Stats */}
        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="font-bold text-gray-800 mb-3 text-sm">Today's Activity</h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-xl font-bold text-orange-600">{counts.farmers}</p>
              <p className="text-xs text-gray-500">Farmers</p>
            </div>
            <div>
              <p className="text-xl font-bold text-blue-600">{counts.receipts}</p>
              <p className="text-xs text-gray-500">Receipts</p>
            </div>
            <div>
              <p className="text-xl font-bold text-green-600">{counts.pending}</p>
              <p className="text-xs text-gray-500">Pending</p>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-800">
          <p className="font-bold mb-1">💡 How it works:</p>
          <ol className="list-decimal list-inside space-y-1 text-xs">
            <li>Register farmers with photos (works offline)</li>
            <li>Create warehouse receipts with crop images</li>
            <li>Everything saves to your phone automatically</li>
            <li>Tap "Sync Now" when you have internet</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
