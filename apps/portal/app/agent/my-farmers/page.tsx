"use client";

import { nle } from "@/lib/currency";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getRejected } from "@/lib/offline-sync";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const CACHE_KEY = "agri_archive_cache";

function readLocal(key: string): any[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

const fmtNum = (n: any) => (n == null || n === "" ? "-" : Number(n).toLocaleString());
const fmtDate = (d: any) => (d ? new Date(d).toLocaleDateString() : "-");

export default function MyFarmers() {
  const router = useRouter();
  const [tab, setTab] = useState<"farmers" | "receipts">("farmers");
  const [farmers, setFarmers] = useState<any[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [pendingFarmers, setPendingFarmers] = useState<any[]>([]);
  const [pendingReceipts, setPendingReceipts] = useState<any[]>([]);
  const [rejected, setRejected] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineNote, setOfflineNote] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async (agent: any) => {
    setPendingFarmers(readLocal("agri_offline_farmers"));
    setPendingReceipts(readLocal("agri_offline_receipts"));
    setRejected(getRejected());

    try {
      const headers = { "x-agent-id": agent.id };
      const [fr, rr] = await Promise.all([
        fetch(`${API_URL}/review/agent/farmers`, { headers }),
        fetch(`${API_URL}/review/agent/receipts`, { headers }),
      ]);
      if (fr.status === 403 || rr.status === 403) {
        setBlocked(true);
        setLoading(false);
        return;
      }
      if (!fr.ok || !rr.ok) throw new Error("failed");
      const f = await fr.json();
      const r = await rr.json();
      setFarmers(Array.isArray(f) ? f : []);
      setReceipts(Array.isArray(r) ? r : []);
      setOfflineNote(false);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ farmers: f, receipts: r }));
      } catch {}
    } catch {
      // No signal: show the last list we saved on this phone
      try {
        const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
        if (c) {
          setFarmers(c.farmers || []);
          setReceipts(c.receipts || []);
        }
      } catch {}
      setOfflineNote(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let agent: any = null;
    try {
      agent = JSON.parse(localStorage.getItem("agri_agent") || "null");
    } catch {}
    if (!agent || !agent.id) {
      router.push("/agent/login");
      return;
    }
    load(agent);
  }, [router, load]);

  const q = search.trim().toLowerCase();
  const shownFarmers = q
    ? farmers.filter((f) => [f.full_name, f.phone, f.id_number, f.location].some((v) => String(v ?? "").toLowerCase().includes(q)))
    : farmers;
  const shownReceipts = q
    ? receipts.filter((r) => [r.receipt_number, r.farmer_name, r.crop_type].some((v) => String(v ?? "").toLowerCase().includes(q)))
    : receipts;

  const Badge = ({ ok, label }: { ok: boolean; label: string }) => (
    <span className={`text-[11px] px-2 py-0.5 rounded-full ${ok ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
      {ok ? "✓" : "✗"} {label}
    </span>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-orange-600 text-white p-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <Link href="/agent/dashboard" className="text-lg">←</Link>
          <h1 className="font-bold">My Records</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        {blocked && (
          <div className="bg-red-50 text-red-700 p-3 rounded-xl text-sm">
            Your agent account is not active. Please contact the office.
          </div>
        )}
        {offlineNote && !blocked && (
          <div className="bg-yellow-50 text-yellow-800 p-3 rounded-xl text-xs">
            Could not reach the server. Showing the last list saved on this phone.
          </div>
        )}

        {/* Still on this phone */}
        {(pendingFarmers.length > 0 || pendingReceipts.length > 0) && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
            <p className="font-bold text-yellow-800 text-sm mb-2">Waiting to upload</p>
            <ul className="space-y-1 text-xs text-yellow-900">
              {pendingFarmers.map((f, i) => (
                <li key={`pf${i}`}>👨‍🌾 {f.fullName} ({f.phone})</li>
              ))}
              {pendingReceipts.map((r, i) => (
                <li key={`pr${i}`}>📋 {r.cropType}, {fmtNum(r.netWeightKg)} kg</li>
              ))}
            </ul>
            <p className="text-[11px] text-yellow-700 mt-2">They upload when you have internet. Open the dashboard to sync.</p>
          </div>
        )}

        {/* Refused by the server */}
        {rejected.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="font-bold text-red-800 text-sm mb-2">{rejected.length} could not be saved</p>
            <ul className="space-y-1 text-xs text-red-900">
              {rejected.map((r, i) => (
                <li key={i}>
                  {r.type === "farmer" ? "Farmer" : "Receipt"}: {r.label}. {r.reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex gap-2">
          <button onClick={() => setTab("farmers")} className={`flex-1 py-2 rounded-xl text-sm font-medium ${tab === "farmers" ? "bg-orange-600 text-white" : "bg-white text-gray-700 shadow"}`}>
            Farmers ({farmers.length})
          </button>
          <button onClick={() => setTab("receipts")} className={`flex-1 py-2 rounded-xl text-sm font-medium ${tab === "receipts" ? "bg-orange-600 text-white" : "bg-white text-gray-700 shadow"}`}>
            Receipts ({receipts.length})
          </button>
        </div>

        <input
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white"
        />

        {loading && <p className="text-center text-gray-500 text-sm py-6">Loading...</p>}

        {!loading && tab === "farmers" && (
          <div className="space-y-2">
            {shownFarmers.map((f) => (
              <div key={f.id} className="bg-white rounded-xl shadow p-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-bold text-gray-800 text-sm">{f.full_name}</p>
                    <p className="text-xs text-gray-500">{f.phone}</p>
                  </div>
                  <span className="text-[11px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full whitespace-nowrap">On server ✓</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">{f.location || "-"}</p>
                <p className="text-xs text-gray-500">National ID: {f.id_number || "-"}</p>
                <div className="flex gap-2 flex-wrap mt-2">
                  <Badge ok={!!f.has_photo} label="Photo" />
                  <Badge ok={!!f.has_id_photo} label="ID card" />
                  <span className="text-[11px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{f.receipt_count ?? 0} receipts</span>
                </div>
                <p className="text-[11px] text-gray-400 mt-2">Registered {fmtDate(f.created_at)}</p>
              </div>
            ))}
            {shownFarmers.length === 0 && <p className="text-center text-gray-500 text-sm py-6">No farmers yet.</p>}
          </div>
        )}

        {!loading && tab === "receipts" && (
          <div className="space-y-2">
            {shownReceipts.map((r) => (
              <div key={r.id} className="bg-white rounded-xl shadow p-3">
                <div className="flex justify-between items-start gap-2">
                  <p className="font-bold text-gray-800 text-sm">{r.farmer_name || "Unknown farmer"}</p>
                  <span className="text-[11px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full whitespace-nowrap">On server ✓</span>
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  {r.crop_type} · {fmtNum(r.net_weight_kg)} kg · {nle(r.total_value)}
                </p>
                <p className="text-[11px] text-gray-400 mt-1 font-mono">{r.receipt_number}</p>
                {r.verify_code && (
                  <a href={`/r/${r.verify_code}`} target="_blank" rel="noreferrer" className="text-xs text-orange-600 underline">View QR receipt →</a>
                )}
                <p className="text-[11px] text-gray-400">
                  {fmtDate(r.created_at)}{r.quality_grade ? ` · Grade ${r.quality_grade}` : ""}
                </p>
              </div>
            ))}
            {shownReceipts.length === 0 && <p className="text-center text-gray-500 text-sm py-6">No receipts yet.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
