"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { clearRejected, getOfflineCounts, getRejected, syncAll } from "@/lib/offline-sync";

export default function AgentDashboard() {
  const router = useRouter();
  const [agentName, setAgentName] = useState("");
  const [counts, setCounts] = useState({ pending: 0, farmers: 0, receipts: 0, rejected: 0 });
  const [rejected, setRejected] = useState<any[]>([]);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);
  const syncingRef = useRef(false); // stops two syncs running at once

  const refresh = useCallback(() => {
    setCounts(getOfflineCounts());
    setRejected(getRejected());
  }, []);

  const handleSync = useCallback(async () => {
    if (syncingRef.current || !navigator.onLine) return;
    syncingRef.current = true;
    setSyncing(true);
    try {
      setSyncResult(await syncAll());
    } catch {
      setSyncResult({ success: 0, failed: 0, rejected: 0, error: true });
    }
    refresh();
    setSyncing(false);
    syncingRef.current = false;
  }, [refresh]);

  useEffect(() => {
    let agent: any = null;
    try {
      agent = JSON.parse(localStorage.getItem("agri_agent") || "null");
    } catch {}
    if (!agent || !agent.id) {
      router.push("/agent/login");
      return;
    }
    setAgentName(agent.fullName || agent.name || "");
    refresh();
    setOnline(navigator.onLine);

    const handleOnline = () => {
      setOnline(true);
      // Back online: upload anything waiting on this phone automatically
      if (getOfflineCounts().pending > 0) handleSync();
    };
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [router, refresh, handleSync]);

  const resultTone = syncResult
    ? syncResult.error || syncResult.rejected > 0
      ? "bg-red-50 text-red-700"
      : syncResult.failed > 0
      ? "bg-yellow-50 text-yellow-800"
      : "bg-green-50 text-green-700"
    : "";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-orange-600 text-white p-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <div>
            <h1 className="font-bold">Field Agent{agentName ? `: ${agentName}` : ""}</h1>
            <p className="text-xs text-orange-200 flex items-center gap-1">
              {online ? "🟢 Online" : "🔴 Offline"}
            </p>
          </div>
          <button
            onClick={() => { localStorage.removeItem("agri_agent"); router.push("/"); }}
            className="text-xs bg-orange-700 px-3 py-1 rounded-lg"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        {/* Waiting to upload */}
        {counts.pending > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex justify-between items-center">
            <div>
              <p className="font-bold text-yellow-800 text-sm">{counts.pending} items to sync</p>
              <p className="text-xs text-yellow-600">Farmers & receipts saved on this phone</p>
            </div>
            <button
              onClick={handleSync}
              disabled={!online || syncing}
              className="bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
            >
              {syncing ? "Syncing..." : "Sync Now"}
            </button>
          </div>
        )}

        {/* Result of the last sync: stays until dismissed */}
        {syncResult && (
          <div className={`${resultTone} p-3 rounded-xl text-sm flex justify-between items-start gap-3`}>
            <div>
              {syncResult.error ? (
                <p>Sync could not run. Check your connection and try again.</p>
              ) : syncResult.success + syncResult.failed + syncResult.rejected === 0 ? (
                <p>Nothing to sync.</p>
              ) : (
                <>
                  <p className="font-medium">
                    {syncResult.success} uploaded
                    {syncResult.failed > 0 && `, ${syncResult.failed} waiting to retry`}
                    {syncResult.rejected > 0 && `, ${syncResult.rejected} refused`}
                  </p>
                  {syncResult.failed > 0 && (
                    <p className="text-xs mt-1">The server may be waking up or your signal is weak. They stay on your phone, so tap Sync Now again in a minute.</p>
                  )}
                  {syncResult.rejected > 0 && <p className="text-xs mt-1">See the red box below for why.</p>}
                </>
              )}
            </div>
            <button onClick={() => setSyncResult(null)} className="text-lg leading-none">✕</button>
          </div>
        )}

        {/* Records the server refused */}
        {rejected.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <div className="flex justify-between items-center mb-2">
              <p className="font-bold text-red-800 text-sm">{rejected.length} could not be saved</p>
              <button
                onClick={() => { clearRejected(); refresh(); }}
                className="text-xs bg-red-600 text-white px-3 py-1 rounded-lg"
              >
                Clear
              </button>
            </div>
            <ul className="space-y-2">
              {rejected.map((r, i) => (
                <li key={i} className="text-xs text-red-900 bg-white rounded-lg p-2">
                  <p className="font-medium">
                    {r.type === "farmer" ? "Farmer" : "Receipt"}: {r.label}
                    {r.phone ? ` (${r.phone})` : ""}
                  </p>
                  <p className="text-red-700">{r.reason}</p>
                </li>
              ))}
            </ul>
            <p className="text-xs text-red-700 mt-2">Fix the problem, then register or create it again. Tap Clear when you have noted these.</p>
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

        <Link href="/agent/my-farmers" className="block bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition">
          <p className="font-bold text-sm text-gray-800">📁 My Records</p>
          <p className="text-xs text-gray-400">Farmers & receipts I have registered</p>
        </Link>

        {/* Stats */}
        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="font-bold text-gray-800 mb-3 text-sm">Waiting on this phone</h3>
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
              <p className="text-xs text-gray-500">To upload</p>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-800">
          <p className="font-bold mb-1">💡 How it works:</p>
          <ol className="list-decimal list-inside space-y-1 text-xs">
            <li>Register farmers with their ID card and photo (works offline)</li>
            <li>Create warehouse receipts with crop images</li>
            <li>Everything saves to your phone automatically</li>
            <li>When you get internet it uploads by itself, or tap "Sync Now"</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
