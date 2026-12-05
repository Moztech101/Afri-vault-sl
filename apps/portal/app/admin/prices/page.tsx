"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const REFRESH_MS = 60000;

const COMMON_CROPS = [
  "Rice", "Cassava", "Groundnut", "Maize", "Palm Oil", "Cocoa", "Coffee",
  "Pepper", "Sweet Potato", "Beans", "Millet", "Ginger",
];

const money = (v: any) => `Le ${Math.round(Number(v) || 0).toLocaleString()}`;
const when = (d: any) => {
  const t = new Date(d);
  return isNaN(t.getTime()) ? "-" : t.toLocaleString();
};

function adminId(): string {
  try {
    const a = JSON.parse(localStorage.getItem("agri_admin") || "{}");
    return String(a.id || a.adminId || "");
  } catch {
    return "";
  }
}

async function getJson(url: string): Promise<any> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default function PricesPage() {
  const [board, setBoard] = useState<any[]>([]);
  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [search, setSearch] = useState("");

  const [cropType, setCropType] = useState("");
  const [variety, setVariety] = useState("");
  const [grade, setGrade] = useState("");
  const [priceType, setPriceType] = useState("farmgate");
  const [pricePerKg, setPricePerKg] = useState("");
  const [marketLocation, setMarketLocation] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const [b, r] = await Promise.all([
      getJson(`${API_URL}/market-prices/board`),
      getJson(`${API_URL}/market-prices/recent`),
    ]);
    setFailed(b === null && r === null);
    if (Array.isArray(b)) setBoard(b);
    if (Array.isArray(r)) setRecent(r);
    setUpdatedAt(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!cropType.trim()) return setMsg({ ok: false, text: "Choose or type a crop." });
    if (!(Number(pricePerKg) > 0)) return setMsg({ ok: false, text: "Enter a price per kg." });
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/market-prices`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-id": adminId() },
        body: JSON.stringify({
          cropType, variety, grade, priceType,
          pricePerKg: Number(pricePerKg), marketLocation,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg({
          ok: false,
          text: res.status === 401 ? "Please log in again as admin." : data?.message || "Could not save the price.",
        });
      } else {
        setMsg({ ok: true, text: `Saved: ${cropType} ${money(pricePerKg)}/kg (${priceType})` });
        setPricePerKg("");
        await load();
      }
    } catch {
      setMsg({ ok: false, text: "Network problem. Try again." });
    }
    setSaving(false);
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this price entry? It will also disappear from the analytics charts.")) return;
    try {
      const res = await fetch(`${API_URL}/market-prices/${id}`, {
        method: "DELETE",
        headers: { "x-admin-id": adminId() },
      });
      if (!res.ok) alert("Could not delete. Please log in again.");
    } catch {
      alert("Network problem. Try again.");
    }
    load();
  };

  const q = search.trim().toLowerCase();
  const shownBoard = q ? board.filter((p) => `${p.crop_type} ${p.variety || ""}`.toLowerCase().includes(q)) : board;
  const cropOptions = Array.from(new Set([...COMMON_CROPS, ...board.map((b) => b.crop_type)])).sort();

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-start gap-3 flex-wrap mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">💎 Market Price Board</h1>
          <p className="text-gray-500">Current prices per kg. Entries here also feed Price Analytics.</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-gray-500">
          <span className="inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          Live{updatedAt ? ` · updated ${updatedAt.toLocaleTimeString()}` : ""}
          <button onClick={load} className="ml-2 text-green-700 underline">Refresh</button>
        </span>
      </div>

      {failed && (
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
          Could not load prices. It will try again automatically.
        </div>
      )}

      {/* Update price form */}
      <form onSubmit={save} className="bg-white rounded-xl shadow p-4 mb-6">
        <h2 className="font-bold text-gray-800 mb-3">➕ Update a price</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Crop *</label>
            <input list="crop-list" value={cropType} onChange={(e) => setCropType(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. Rice" />
            <datalist id="crop-list">
              {cropOptions.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Variety</label>
            <input value={variety} onChange={(e) => setVariety(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. Local" />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Grade</label>
            <select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              <option value="">Any</option>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Price type *</label>
            <select value={priceType} onChange={(e) => setPriceType(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              <option value="farmgate">Farmgate (paid to farmer)</option>
              <option value="wholesale">Wholesale (paid by buyer)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Price per kg (Le) *</label>
            <input type="number" inputMode="decimal" min="0" step="any" value={pricePerKg} onChange={(e) => setPricePerKg(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. 12000" />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Market</label>
            <input value={marketLocation} onChange={(e) => setMarketLocation(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. Freetown" />
          </div>
        </div>
        <div className="flex items-center gap-3 mt-4 flex-wrap">
          <button disabled={saving} className="bg-green-600 text-white px-5 py-2 rounded-lg disabled:opacity-50">
            {saving ? "Saving..." : "Save price"}
          </button>
          {msg && <span className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</span>}
        </div>
      </form>

      {/* Board */}
      <div className="flex justify-between items-center mb-2 gap-3 flex-wrap">
        <h2 className="font-bold text-gray-800">Current prices</h2>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search crop..." className="px-3 py-1.5 border rounded-lg text-sm" />
      </div>
      <div className="bg-white rounded-xl shadow overflow-x-auto mb-6">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold">Crop</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Price / kg</th>
              <th className="px-4 py-3 font-semibold">Change</th>
              <th className="px-4 py-3 font-semibold">Updated</th>
            </tr>
          </thead>
          <tbody>
            {shownBoard.map((p) => {
              const prev = Number(p.previous_price);
              const cur = Number(p.price_per_kg);
              const hasPrev = p.previous_price !== null && p.previous_price !== undefined && prev > 0;
              const pct = hasPrev ? ((cur - prev) / prev) * 100 : 0;
              return (
                <tr key={p.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{p.crop_type} {p.variety || ""}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${p.price_type === "farmgate" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>{p.price_type}</span>
                  </td>
                  <td className="px-4 py-3 font-bold">{money(p.price_per_kg)}</td>
                  <td className="px-4 py-3 text-xs font-bold">
                    {hasPrev ? (
                      <span className={pct >= 0 ? "text-green-600" : "text-red-600"}>
                        {pct >= 0 ? "▲" : "▼"} {Math.abs(pct).toFixed(1)}%
                      </span>
                    ) : (
                      <span className="text-gray-400 font-normal">first entry</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{when(p.recorded_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {shownBoard.length === 0 && (
          <p className="text-center text-gray-500 text-sm p-8">
            {board.length === 0 ? "No prices yet. Add the first one above." : "No crop matches your search."}
          </p>
        )}
      </div>

      {/* History with delete */}
      <h2 className="font-bold text-gray-800 mb-2">Recent entries</h2>
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold">When</th>
              <th className="px-4 py-3 font-semibold">Crop</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Price / kg</th>
              <th className="px-4 py-3 font-semibold"></th>
            </tr>
          </thead>
          <tbody>
            {recent.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-4 py-2 text-xs text-gray-500">{when(r.recorded_at)}</td>
                <td className="px-4 py-2">{r.crop_type} {r.variety || ""}</td>
                <td className="px-4 py-2 text-xs">{r.price_type}</td>
                <td className="px-4 py-2 font-medium">{money(r.price_per_kg)}</td>
                <td className="px-4 py-2 text-right">
                  <button onClick={() => remove(r.id)} className="text-xs text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {recent.length === 0 && <p className="text-center text-gray-500 text-sm p-6">No entries yet.</p>}
      </div>
    </div>
  );
}
