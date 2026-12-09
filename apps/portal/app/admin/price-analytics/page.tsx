"use client";

import { nle } from "@/lib/currency";
import { boardUnit } from "@/lib/units";
import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const REFRESH_MS = 60000; // update every 60 seconds

function adminId(): string {
  try {
    const a = JSON.parse(localStorage.getItem("agri_admin") || "{}");
    return String(a.id || a.adminId || "");
  } catch {
    return "";
  }
}

// Read a reply exactly once. Returns null if anything goes wrong.
async function getJson(url: string): Promise<any> {
  try {
    const res = await fetch(url, { cache: "no-store", headers: { "x-admin-id": adminId() } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

const toList = (v: any): any[] => (Array.isArray(v) ? v : []);
const num = (v: any) => Number(v) || 0;
const money = (v: any) => nle(v);
const dayOf = (d: any) => String(d ?? "").slice(0, 10);
const niceDate = (d: any) => {
  const t = new Date(d);
  return isNaN(t.getTime()) ? "-" : t.toLocaleDateString();
};

type Point = { date: string; value: number };

// One average price per day, oldest to newest, last 30 days
function buildSeries(rows: any[], crop: string): Point[] {
  const byDay = new Map<string, number[]>();
  for (const r of rows) {
    if (crop && r.crop_type !== crop) continue;
    const day = dayOf(r.date);
    if (!day) continue;
    const list = byDay.get(day) || [];
    list.push(num(r.avg_price));
    byDay.set(day, list);
  }
  return Array.from(byDay.entries())
    .map(([date, vals]) => ({ date, value: vals.reduce((a, b) => a + b, 0) / vals.length }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);
}

function LineChart({ points, stroke }: { points: Point[]; stroke: string }) {
  if (points.length === 0) {
    return <p className="text-gray-400 text-sm py-10 text-center">No price history yet</p>;
  }
  const W = 600;
  const H = 190;
  const PAD = 30;
  const vals = points.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min || 1;
  const x = (i: number) => (points.length === 1 ? W / 2 : PAD + (i * (W - 2 * PAD)) / (points.length - 1));
  const y = (v: number) => H - PAD - ((v - min) / range) * (H - 2 * PAD);
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48">
      <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="#e5e7eb" />
      <path d={path} fill="none" stroke={stroke} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <circle key={p.date} cx={x(i)} cy={y(p.value)} r={4} fill={stroke}>
          <title>{`${p.date}: ${money(p.value)}`}</title>
        </circle>
      ))}
      <text x={PAD} y={14} fontSize="11" fill="#6b7280">High {nle(Math.round(max))}</text>
      <text x={PAD} y={H - PAD - 8} fontSize="11" fill="#6b7280">Low {nle(Math.round(min))}</text>
      <text x={PAD} y={H - 8} fontSize="11" fill="#6b7280">{points[0].date.slice(5)}</text>
      <text x={W - PAD} y={H - 8} fontSize="11" fill="#6b7280" textAnchor="end">{points[points.length - 1].date.slice(5)}</text>
    </svg>
  );
}

export default function PriceAnalyticsPage() {
  const [trends, setTrends] = useState<any>(null);
  const [currentPrices, setCurrentPrices] = useState<any[]>([]);
  const [changes, setChanges] = useState<any[]>([]);
  const [selectedCrop, setSelectedCrop] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [auto, setAuto] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    const [t, c, ch] = await Promise.all([
      getJson(`${API_URL}/price-history/trends`),
      getJson(`${API_URL}/price-history/current`),
      getJson(`${API_URL}/price-history/changes`),
    ]);
    setFailed(t === null && c === null && ch === null);
    if (t !== null) setTrends(t);
    if (c !== null) setCurrentPrices(toList(c));
    if (ch !== null) setChanges(toList(ch));
    setUpdatedAt(new Date());
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Refresh by itself while the tab is open and visible
  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [auto, load]);

  const crops = useMemo(() => {
    const names = [...currentPrices, ...changes].map((p) => p.crop_type).filter(Boolean);
    return Array.from(new Set(names)).sort();
  }, [currentPrices, changes]);

  const shownChanges = selectedCrop ? changes.filter((c) => c.crop_type === selectedCrop) : changes;
  const shownPrices = selectedCrop ? currentPrices.filter((p) => p.crop_type === selectedCrop) : currentPrices;

  const scale = selectedCrop ? boardUnit(selectedCrop).size : 1;
  const scaleLabel = selectedCrop ? `per ${boardUnit(selectedCrop).label}` : "per bag (choose a crop for exact bag size)";
  const farmgate = useMemo(() => buildSeries(toList(trends?.farmgate), selectedCrop).map((p: any) => ({ ...p, value: Number(p.value) * scale })), [trends, selectedCrop, scale]);
  const wholesale = useMemo(() => buildSeries(toList(trends?.wholesale), selectedCrop).map((p: any) => ({ ...p, value: Number(p.value) * scale })), [trends, selectedCrop, scale]);

  const lastFarm = farmgate.length ? farmgate[farmgate.length - 1].value : null;
  const lastWhole = wholesale.length ? wholesale[wholesale.length - 1].value : null;
  const margin = lastFarm !== null && lastWhole !== null ? lastWhole - lastFarm : null;
  const marginPct = margin !== null && lastFarm ? (margin / lastFarm) * 100 : null;

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-start gap-3 flex-wrap mb-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">📈 Live Price Analytics</h1>
          <p className="text-gray-500">Price trends and market movements</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className={`inline-block w-2 h-2 rounded-full ${auto ? "bg-green-500 animate-pulse" : "bg-gray-400"}`} />
            {auto ? "Live" : "Paused"}
            {updatedAt ? ` · updated ${updatedAt.toLocaleTimeString()}` : ""}
          </span>
          <label className="flex items-center gap-1.5 text-xs text-gray-600">
            <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
            Auto-refresh
          </label>
          <button onClick={load} disabled={refreshing} className="text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg disabled:opacity-50">
            {refreshing ? "Refreshing..." : "🔄 Refresh now"}
          </button>
        </div>
      </div>

      {failed && (
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg my-4 text-sm">
          Could not load prices. Check the connection. It will try again automatically.
        </div>
      )}

      {shownChanges.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-6">
          {shownChanges.map((p) => {
            const pct = Number(p.change_percent);
            const hasPct = p.change_percent !== null && p.change_percent !== undefined && !isNaN(pct);
            return (
              <div key={p.crop_type} className="bg-white rounded-xl shadow p-4">
                <p className="text-xs text-gray-500 font-medium">{p.crop_type}</p>
                <p className="text-xl font-bold text-gray-800">{money(p.current_price)}</p>
                {hasPct ? (
                  <p className={`text-xs font-bold ${pct >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {pct >= 0 ? "▲" : "▼"} {Math.abs(pct).toFixed(2)}%
                  </p>
                ) : (
                  <p className="text-xs text-gray-400">No change data</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-white rounded-xl shadow p-4 mb-6 flex items-end gap-4 flex-wrap">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Filter by crop</label>
          <select value={selectedCrop} onChange={(e) => setSelectedCrop(e.target.value)} className="w-full md:w-64 px-3 py-2 border rounded-lg">
            <option value="">All crops</option>
            {crops.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        {margin !== null && (
          <div className="bg-amber-50 rounded-lg px-4 py-2">
            <p className="text-xs text-amber-700">Wholesale − farmgate margin (latest)</p>
            <p className="font-bold text-amber-900">
              {margin >= 0 ? "+" : "-"}{nle(Math.abs(Math.round(margin)))}
              {marginPct !== null ? ` (${marginPct.toFixed(1)}%)` : ""}
            </p>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="font-bold text-gray-800">🌾 Farmgate prices</h3>
          <p className="text-xs text-gray-500 mb-2">What farmers receive, {scaleLabel}</p>
          <LineChart points={farmgate} stroke="#16a34a" />
        </div>
        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="font-bold text-gray-800">🏭 Wholesale prices</h3>
          <p className="text-xs text-gray-500 mb-2">What buyers pay, {scaleLabel}</p>
          <LineChart points={wholesale} stroke="#2563eb" />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-x-auto mt-6">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold">Crop</th>
              <th className="px-4 py-3 font-semibold">Current price</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Last updated</th>
            </tr>
          </thead>
          <tbody>
            {shownPrices.map((p, i) => (
              <tr key={i} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{p.crop_type} {p.variety || ""}</td>
                <td className="px-4 py-3 font-bold">{money(Number(p.price_per_kg) * boardUnit(p.crop_type).size)}<span className="text-xs font-normal text-gray-400"> /{boardUnit(p.crop_type).label}</span></td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${p.price_type === "farmgate" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
                    {p.price_type}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs">{niceDate(p.recorded_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shownPrices.length === 0 && (
          <p className="text-center text-gray-500 text-sm p-8">No prices recorded yet.</p>
        )}
      </div>
    </div>
  );
}
