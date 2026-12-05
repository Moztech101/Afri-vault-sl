"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const RATE = 100;

const pick = (o: any, ...keys: string[]) => {
  for (const k of keys) {
    if (o && o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k];
  }
  return undefined;
};

async function fetchList(url: string, headers: Record<string, string> = {}): Promise<any[]> {
  try {
    const res = await fetch(url, { headers, cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function adminId(): string {
  try {
    const a = JSON.parse(localStorage.getItem("agri_admin") || "{}");
    return String(a.id || a.adminId || "");
  } catch {
    return "";
  }
}

const money = (v: any) => `Le ${Math.round(Number(v) || 0).toLocaleString()}`;
const kg = (v: any) => `${(Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })} kg`;

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<string | null>(null);

  const load = async () => {
    const wh = await fetchList(`${API_URL}/warehouses`);
    let r = await fetchList(`${API_URL}/review/receipts`, { "x-admin-id": adminId() });
    if (r.length === 0) r = await fetchList(`${API_URL}/intake-receipts`);
    setWarehouses(wh);
    setReceipts(r);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, any>();
    const ensure = (key: string, name: string, location: string) => {
      if (!map.has(key)) map.set(key, { key, name, location, receipts: 0, kg: 0, value: 0, crops: new Map<string, number>() });
      return map.get(key);
    };
    // Show every warehouse, even empty ones
    for (const w of warehouses) {
      ensure(String(w.id), String(pick(w, "warehouse_name", "name") || "Warehouse"), String(w.location || ""));
    }
    for (const r of receipts) {
      const wid = pick(r, "warehouse_id");
      const key = wid ? String(wid) : "none";
      const g = ensure(key, wid ? String(pick(r, "warehouse_name") || String(wid).slice(0, 8)) : "Not assigned", "");
      const weight = Number(pick(r, "net_weight_kg", "netWeightKg")) || 0;
      g.receipts += 1;
      g.kg += weight;
      g.value += Number(pick(r, "total_value", "totalValue")) || 0;
      const crop = String(pick(r, "crop_type", "cropType") || "Unknown");
      g.crops.set(crop, (g.crops.get(crop) || 0) + weight);
    }
    return Array.from(map.values()).sort((a, b) => b.kg - a.kg);
  }, [warehouses, receipts]);

  const totalKg = groups.reduce((s, g) => s + g.kg, 0);
  const totalValue = groups.reduce((s, g) => s + g.value, 0);

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-center gap-3 flex-wrap mb-2">
        <h1 className="text-2xl font-bold text-gray-800">🏬 Warehouses &amp; Stock</h1>
        <button onClick={load} className="text-sm bg-gray-100 px-3 py-2 rounded-lg">🔄 Refresh</button>
      </div>
      <p className="text-gray-500 mb-6">Produce received into each warehouse, from intake receipts.</p>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-blue-50 rounded-xl p-3 text-center">
          <p className="text-xs text-blue-600">Warehouses</p>
          <p className="font-bold text-blue-800">{warehouses.length}</p>
        </div>
        <div className="bg-green-50 rounded-xl p-3 text-center">
          <p className="text-xs text-green-600">Total received</p>
          <p className="font-bold text-green-800">{kg(totalKg)}</p>
        </div>
        <div className="bg-purple-50 rounded-xl p-3 text-center">
          <p className="text-xs text-purple-600">Value</p>
          <p className="font-bold text-purple-800">{money(totalValue)}</p>
        </div>
      </div>

      <div className="space-y-3">
        {groups.map((g) => {
          const isOpen = open === g.key;
          const crops = Array.from(g.crops.entries() as Iterable<[string, number]>).sort((a, b) => b[1] - a[1]);
          return (
            <div key={g.key} className="bg-white rounded-xl shadow">
              <button onClick={() => setOpen(isOpen ? null : g.key)} className="w-full text-left p-4 flex justify-between items-center gap-3">
                <div>
                  <p className="font-bold text-gray-800">{g.name}</p>
                  <p className="text-xs text-gray-500">{g.location || "No location"} · {g.receipts} receipt(s)</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-green-700">{kg(g.kg)}</p>
                  <p className="text-xs text-gray-500">{money(g.value)}</p>
                </div>
              </button>
              {isOpen && (
                <div className="border-t px-4 py-3 text-sm">
                  {crops.length === 0 ? (
                    <p className="text-gray-400">Nothing received yet.</p>
                  ) : (
                    <table className="w-full">
                      <tbody>
                        {crops.map(([crop, w]) => (
                          <tr key={crop} className="border-b last:border-0">
                            <td className="py-2">{crop}</td>
                            <td className="py-2 text-right font-medium">{kg(w)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <p className="text-xs text-gray-500 mt-2">Storage fee at full stock: about {money(g.kg * RATE)} per month</p>
                </div>
              )}
            </div>
          );
        })}
        {groups.length === 0 && <p className="text-center text-gray-500 p-10">No warehouses or receipts yet.</p>}
      </div>
    </div>
  );
}
