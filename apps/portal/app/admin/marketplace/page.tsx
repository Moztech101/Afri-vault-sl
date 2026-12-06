"use client";

import { useCallback, useEffect, useState } from "react";
import { nle } from "@/lib/currency";
import { baseUnit, defaultPreset, gradesFor, plural, presetsFor, unitLabel, waLink } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const n = (v: any) => Number(v) || 0;
const num = (v: any) => n(v).toLocaleString(undefined, { maximumFractionDigits: 1 });

function adminId(): string {
  try {
    const a = JSON.parse(localStorage.getItem("agri_admin") || "{}");
    return String(a.id || a.adminId || "");
  } catch {
    return "";
  }
}

async function api(path: string, method = "GET", body?: any) {
  const res = await fetch(`${API_URL}/marketplace/${path}`, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json", "x-admin-id": adminId() },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || "Something went wrong");
  return data;
}

const COMMON_CROPS = ["Rice", "Cassava", "Groundnut", "Maize", "Cocoa", "Coffee", "Pepper", "Palm oil", "Beans", "Ginger", "Sweet potato"];

function ItemRow({ item, onSaved }: { item: any; onSaved: () => void }) {
  const [crop, setCrop] = useState<string>(item.crop_type || "");
  const first = defaultPreset(crop);
  const [sellUnit, setSellUnit] = useState<string>(item.sell_unit && item.unit_size ? item.sell_unit : first.unit);
  const [size, setSize] = useState<string>(String(n(item.unit_size) || first.size));
  const [price, setPrice] = useState<string>(item.list_price_per_unit ? String(n(item.list_price_per_unit)) : "");
  const [minUnits, setMinUnits] = useState<string>(String(n(item.min_order_units) || 1));
  const [grade, setGrade] = useState<string>(item.grade || "");
  const [desc, setDesc] = useState<string>(item.description || "");
  const [listed, setListed] = useState<boolean>(!!item.listed);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const sz = n(size);
  const available = sz > 0 ? Math.floor(n(item.net_weight_kg) / sz) : 0;
  const label = unitLabel(crop, sellUnit, sz);
  const perBase = sz > 0 && n(price) > 0 ? n(price) / sz : 0;
  const costPerBase = n(item.purchase_price_per_kg) || (n(item.net_weight_kg) > 0 ? n(item.total_purchase_cost) / n(item.net_weight_kg) : 0);
  const ratio = costPerBase > 0 && perBase > 0 ? perBase / costPerBase : 0;
  const currencyMismatch = ratio > 0 && (ratio < 0.2 || ratio > 20);
  const margin = ratio > 0 && !currencyMismatch ? (ratio - 1) * 100 : null;
  const grades = gradesFor(crop);

  const pickCrop = (value: string) => {
    setCrop(value);
    const p = defaultPreset(value);
    // Suggest the usual bag size when the crop changes (you can still edit it)
    if (!item.unit_size) {
      setSellUnit(p.unit);
      setSize(String(p.size));
    }
  };

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api(`admin/items/${item.id}`, "POST", {
        cropType: crop,
        listed,
        sellUnit,
        unitSize: sz,
        listPricePerUnit: price,
        minOrderUnits: minUnits,
        grade,
        description: desc,
      });
      setMsg({ ok: true, text: "Saved" });
      onSaved();
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
    }
    setSaving(false);
  };

  return (
    <div className="bg-white rounded-xl shadow p-4">
      <div className="flex justify-between items-start gap-2 flex-wrap">
        <div>
          <p className="font-bold text-gray-800">{crop || "Crop not recorded"} {item.variety || ""}</p>
          <p className="text-xs text-gray-500">
            {num(item.net_weight_kg)} {baseUnit(sellUnit)} in stock · {item.warehouse_name || "No warehouse"}
            {item.moisture_level ? ` · moisture ${item.moisture_level}%` : ""}
          </p>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full ${listed ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
          {listed ? "Listed" : "Not listed"}
        </span>
      </div>

      <div className="mt-3">
        <label className="block text-xs text-gray-600 mb-1">Crop {crop ? "" : "(required to list)"}</label>
        <input
          list="crop-names"
          value={crop}
          onChange={(e) => pickCrop(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg text-sm"
          placeholder="Choose or type, e.g. Rice"
        />
        <datalist id="crop-names">
          {COMMON_CROPS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>

      <div className="flex gap-2 flex-wrap mt-3">
        {presetsFor(crop).map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => { setSellUnit(p.unit); setSize(String(p.size)); }}
            className={`text-xs px-3 py-1.5 rounded-full border ${sellUnit === p.unit && sz === p.size ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-600"}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
        <div>
          <label className="block text-xs text-gray-600 mb-1">{sellUnit === "batta" ? "Litres per batta" : "kg printed on the bag"}</label>
          <input type="number" min="1" value={size} onChange={(e) => setSize(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Price per {label} (NLe)</label>
          <input type="number" min="0" step="any" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Minimum order ({plural(label, 2)})</label>
          <input type="number" min="1" value={minUnits} onChange={(e) => setMinUnits(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Grade</label>
          <select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
            <option value="">Not graded</option>
            {grades.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
            {grade && !grades.includes(grade) && <option value={grade}>{grade}</option>}
          </select>
        </div>
      </div>

      <div className="mt-3">
        <label className="block text-xs text-gray-600 mb-1">Note for buyers (optional)</label>
        <input value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={500} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="e.g. Freshly harvested, dried to 12%" />
      </div>

      <div className="text-xs text-gray-500 mt-3 space-y-0.5">
        <p>
          Buyers will see <b>{available.toLocaleString()} {plural(label, available)}</b> of {sz} {baseUnit(sellUnit)}
          {perBase ? ` · ${nle(perBase)} per ${baseUnit(sellUnit)}` : ""}
          {item.market_price && sellUnit !== "batta" ? ` · board price ${nle(item.market_price)}/kg` : ""}
        </p>
        {costPerBase > 0 && <p>Your cost: {nle(costPerBase)} per {baseUnit(sellUnit)} as recorded.</p>}
        {margin !== null && <p className={margin >= 0 ? "text-green-700" : "text-red-600"}>Margin {margin.toFixed(1)}%</p>}
        {currencyMismatch && (
          <p className="text-amber-700">
            The recorded cost and this price look like different leone units (old leones vs NLe). Check before listing.
          </p>
        )}
      </div>

      <div className="flex items-center gap-4 mt-3 flex-wrap">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={listed} onChange={(e) => setListed(e.target.checked)} />
          Show on marketplace
        </label>
        <button onClick={save} disabled={saving} className="ml-auto bg-green-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">
          {saving ? "Saving..." : "Save"}
        </button>
        {msg && <span className={`text-xs ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}

export default function AdminMarketplace() {
  const [tab, setTab] = useState<"items" | "orders">("items");
  const [items, setItems] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [i, o] = await Promise.all([api("admin/items"), api("admin/orders")]);
      setItems(Array.isArray(i) ? i : []);
      setOrders(Array.isArray(o) ? o : []);
      setError("");
    } catch (e: any) {
      setError(e.message || "Could not load");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (id: string, what: "confirm" | "cancel") => {
    const text = what === "confirm" ? "Confirm that payment was received? The order will be marked SOLD." : "Cancel this order? The stock goes back on sale.";
    if (!confirm(text)) return;
    try {
      await api(`admin/orders/${id}/${what}`, "POST");
      await load();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const orderQty = (o: any) =>
    o.units ? `${num(o.units)} ${plural(o.unit_label || "bag", n(o.units))} × ${num(o.unit_size)}` : `${num(o.quantity_kg)} kg`;

  const pending = orders.filter((o) => o.status === "pending");
  const listedCount = items.filter((i) => i.listed).length;

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-center gap-3 flex-wrap mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">🛍️ Marketplace</h1>
          <p className="text-gray-500 text-sm">Choose what buyers can see, and handle their orders.</p>
        </div>
        <a href="/marketplace" target="_blank" rel="noreferrer" className="text-sm bg-gray-100 px-3 py-2 rounded-lg">View public page ↗</a>
      </div>

      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-green-50 rounded-xl p-3 text-center"><p className="text-xs text-green-600">Listed lots</p><p className="font-bold text-green-800">{listedCount}</p></div>
        <div className="bg-orange-50 rounded-xl p-3 text-center"><p className="text-xs text-orange-600">Orders waiting</p><p className="font-bold text-orange-800">{pending.length}</p></div>
        <div className="bg-blue-50 rounded-xl p-3 text-center"><p className="text-xs text-blue-600">Stock lots</p><p className="font-bold text-blue-800">{items.length}</p></div>
      </div>

      <div className="flex gap-2 mb-4">
        <button onClick={() => setTab("items")} className={`px-4 py-2 rounded-lg text-sm ${tab === "items" ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>Stock to list</button>
        <button onClick={() => setTab("orders")} className={`px-4 py-2 rounded-lg text-sm ${tab === "orders" ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>
          Orders{pending.length ? ` (${pending.length})` : ""}
        </button>
      </div>

      {tab === "items" ? (
        <div className="space-y-3">
          {items.map((it) => (
            <ItemRow key={it.id} item={it} onSaved={load} />
          ))}
          {items.length === 0 && <p className="text-center text-gray-500 p-10">No company stock yet. In Trading, buy produce from an intake receipt to put it in stock. Prices on the Price Board are only reference prices, they are not stock.</p>}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50">
              <tr>
                {["Date", "Receipt", "Buyer", "Crop", "Quantity", "Total", "Status", "Action"].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold text-gray-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const wa = waLink(
                  o.phone,
                  `Hello ${o.contact_person || o.company_name || ""}, this is AgriVault about your order ${o.receipt_number} (${orderQty(o)} of ${o.crop_type}, total ${nle(o.total_paid)}).`
                );
                return (
                  <tr key={o.id} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3 text-xs">{new Date(o.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 font-mono text-xs">{o.receipt_number}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.company_name || "-"}</p>
                      <p className="text-xs text-gray-500">{o.contact_person || ""} {o.phone ? `· ${o.phone}` : ""}</p>
                      {o.phone && (
                        <div className="flex gap-3 mt-1 text-xs">
                          <a href={`tel:${o.phone}`} className="text-blue-600 underline">Call</a>
                          {wa && <a href={wa} target="_blank" rel="noreferrer" className="text-green-700 underline">WhatsApp</a>}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">{o.crop_type} {o.variety || ""}</td>
                    <td className="px-4 py-3">{orderQty(o)}</td>
                    <td className="px-4 py-3 font-bold">{nle(o.total_paid)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${o.status === "completed" ? "bg-green-100 text-green-700" : o.status === "pending" ? "bg-yellow-100 text-yellow-700" : "bg-gray-100 text-gray-600"}`}>{o.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      {o.status === "pending" && (
                        <div className="flex gap-2">
                          <button onClick={() => act(o.id, "confirm")} className="bg-green-600 text-white text-xs px-3 py-1 rounded-lg whitespace-nowrap">Payment received</button>
                          <button onClick={() => act(o.id, "cancel")} className="bg-gray-200 text-gray-700 text-xs px-3 py-1 rounded-lg">Cancel</button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {orders.length === 0 && <p className="text-center text-gray-500 p-10">No orders yet. Unconfirmed orders are released after 48 hours.</p>}
        </div>
      )}
    </div>
  );
}
