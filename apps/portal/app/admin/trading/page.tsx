"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { nle } from "@/lib/currency";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const pick = (o: any, ...keys: string[]) => {
  for (const k of keys) {
    if (o && o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k];
  }
  return undefined;
};
const n = (v: any) => Number(v) || 0;
const money = (v: any) => nle(v);
const volFmt = (v: any, label?: any) => `${n(v).toLocaleString(undefined, { maximumFractionDigits: 1 })} ${/batta/i.test(String(label || "")) ? "L" : "kg"}`;
const kgFmt = (v: any) => `${n(v).toLocaleString(undefined, { maximumFractionDigits: 1 })} kg`;

async function getJson(url: string): Promise<{ ok: boolean; data: any }> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: null };
  }
}

export default function TradingPage() {
  const [stock, setStock] = useState<any[]>([]);
  const [stockFailed, setStockFailed] = useState(false);
  const [buyers, setBuyers] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [profitByCrop, setProfitByCrop] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sellModal, setSellModal] = useState<any>(null);
  const [sellPrice, setSellPrice] = useState("");
  const [selectedBuyer, setSelectedBuyer] = useState("");
  const [selling, setSelling] = useState(false);
  const [waiting, setWaiting] = useState<any[]>([]);
  const [buyModal, setBuyModal] = useState<any>(null);
  const [buyPrice, setBuyPrice] = useState("");
  const [buying, setBuying] = useState(false);

  const fetchData = async () => {
    const [s, b, st, p, w] = await Promise.all([
      getJson(`${API_URL}/company-stock`),
      getJson(`${API_URL}/buyers/active`),
      getJson(`${API_URL}/company-stock/stats`),
      getJson(`${API_URL}/company-stock/profit-by-crop`),
      getJson(`${API_URL}/intake-receipts/unstocked`),
    ]);
    setWaiting(w.ok && Array.isArray(w.data) ? w.data : []);
    setStockFailed(!s.ok || !Array.isArray(s.data));
    setStock(s.ok && Array.isArray(s.data) ? s.data : []);
    setBuyers(b.ok && Array.isArray(b.data) ? b.data : []);
    setStats(st.ok && st.data && !Array.isArray(st.data) ? st.data : null);
    setProfitByCrop(p.ok && Array.isArray(p.data) ? p.data : []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Cards: accept both old and new field names
  const invested = n(pick(stats, "total_invested", "total_cost"));
  const revenue = pick(stats, "total_revenue") ?? profitByCrop.reduce((s, c) => s + n(pick(c, "total_revenue")), 0);
  const profit = pick(stats, "total_profit") ?? profitByCrop.reduce((s, c) => s + n(pick(c, "total_profit", "profit")), 0);
  const inStockCount = n(pick(stats, "in_stock_count")) || stock.filter((i) => i.status === "in_stock").length;
  const soldCount = n(pick(stats, "sold_count")) || stock.filter((i) => i.status === "sold").length;
  const totalItems = n(pick(stats, "total_items")) || stock.length;
  const inventoryValue = !stockFailed
    ? stock.filter((i) => i.status === "in_stock").reduce((s, i) => s + n(i.total_purchase_cost), 0)
    : soldCount === 0
    ? invested
    : null;

  const openSellModal = (item: any) => {
    setSellModal(item);
    setSellPrice((n(item.purchase_price_per_kg) * 1.2).toFixed(2));
    setSelectedBuyer(buyers.length > 0 ? buyers[0].id : "");
  };

  const handleSell = async () => {
    if (!sellModal || !selectedBuyer || !(n(sellPrice) > 0)) return alert("Choose a buyer and enter a price.");
    setSelling(true);
    try {
      const res = await fetch(`${API_URL}/company-stock/sell/${sellModal.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buyerId: selectedBuyer, sellingPricePerKg: Number(sellPrice) }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(`SOLD! Profit: ${money(data.profit)} (${n(data.marginPercent).toFixed(1)}% margin)`);
        setSellModal(null);
        fetchData();
      } else {
        alert("Sale failed");
      }
    } catch {
      alert("Network error");
    }
    setSelling(false);
  };

  const openBuyModal = (r: any) => {
    setBuyModal(r);
    setBuyPrice(String(n(r.unit_size) > 0 ? n(r.price_per_unit) || "" : n(r.price_per_kg) || ""));
  };

  const handleBuy = async () => {
    if (!buyModal || !(n(buyPrice) > 0)) return alert("Enter the price per bag (or batta) you are paying the farmer.");
    setBuying(true);
    try {
      const res = await fetch(`${API_URL}/company-stock/purchase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(n(buyModal.unit_size) > 0 ? { receiptId: buyModal.id, purchasePricePerUnit: Number(buyPrice) } : { receiptId: buyModal.id, purchasePricePerKg: Number(buyPrice) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setBuyModal(null);
        await fetchData();
      } else {
        alert(data.message || "Could not buy this receipt.");
      }
    } catch {
      alert("Network error");
    }
    setBuying(false);
  };

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  const projected = sellModal ? Math.max(0, (n(sellPrice) - n(sellModal.purchase_price_per_kg)) * n(sellModal.net_weight_kg)) : 0;

  return (
    <div>
      <div className="flex justify-between items-start gap-3 flex-wrap mb-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">💹 AgriVault Trading</h1>
          <p className="text-gray-500">Receipt → Buy into stock → List on the marketplace or sell → Profit</p>
        </div>
        <button onClick={fetchData} className="text-sm bg-gray-100 px-3 py-2 rounded-lg">🔄 Refresh</button>
      </div>

      {stockFailed && (
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg my-4 text-sm">
          The stock list could not be loaded (server error), so the table below is empty. The totals above come from a different
          source and are still correct.
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-6">
        <div className="bg-blue-50 rounded-xl p-4 text-center">
          <p className="text-xs text-blue-600 font-medium">Total Invested</p>
          <p className="text-lg font-bold text-blue-800">{money(invested)}</p>
        </div>
        <div className="bg-green-50 rounded-xl p-4 text-center">
          <p className="text-xs text-green-600 font-medium">Total Revenue</p>
          <p className="text-lg font-bold text-green-800">{money(revenue)}</p>
        </div>
        <div className="bg-purple-50 rounded-xl p-4 text-center">
          <p className="text-xs text-purple-600 font-medium">Total Profit</p>
          <p className="text-lg font-bold text-purple-800">{money(profit)}</p>
        </div>
        <div className="bg-orange-50 rounded-xl p-4 text-center">
          <p className="text-xs text-orange-600 font-medium">Inventory Value</p>
          <p className="text-lg font-bold text-orange-800">{inventoryValue === null ? "-" : money(inventoryValue)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow mb-6 overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center gap-2 flex-wrap">
          <div>
            <h3 className="font-bold text-gray-800">🧾 Farmer receipts waiting to be bought</h3>
            <p className="text-xs text-gray-500">Receipts from the admin or the Agent app appear here. Buying one adds it to company stock.</p>
          </div>
          <span className="bg-orange-100 text-orange-700 text-xs px-2 py-1 rounded-full">{waiting.length} waiting</span>
        </div>
        {waiting.length === 0 ? (
          <p className="p-6 text-center text-sm text-gray-500">
            Nothing waiting. <Link href="/admin/receipts/new" className="text-green-700 underline">Create a receipt</Link>
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {["Receipt", "Farmer", "Crop", "Weight", "Farmer price", "Value", "Warehouse", "Action"].map((h) => (
                    <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {waiting.map((r) => (
                  <tr key={r.id} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs">{r.receipt_number}</td>
                    <td className="px-4 py-3">{r.farmer_name || "-"}</td>
                    <td className="px-4 py-3">{r.crop_type} {r.variety || ""}</td>
                    <td className="px-4 py-3">{volFmt(r.net_weight_kg, r.unit_label)}{n(r.units) > 0 && <div className="text-xs text-gray-500">{n(r.units)} {r.unit_label || "bag"}{n(r.units) === 1 ? "" : "s"} × {n(r.unit_size)} kg</div>}</td>
                    <td className="px-4 py-3">{n(r.units) > 0 ? `${money(r.price_per_unit)}/${r.unit_label || "bag"}` : r.price_per_kg ? `${money(r.price_per_kg)}/kg` : "-"}</td>
                    <td className="px-4 py-3">{r.total_value ? money(r.total_value) : "-"}</td>
                    <td className="px-4 py-3">{r.warehouse_name || "-"}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => openBuyModal(r)} className="bg-blue-600 text-white text-xs px-3 py-1 rounded-lg">Buy into stock</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {buyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => !buying && setBuyModal(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-800">Buy into company stock</h3>
            <p className="text-sm text-gray-500 mb-4">
              {buyModal.farmer_name || "Farmer"} · {buyModal.crop_type} · {volFmt(buyModal.net_weight_kg, buyModal.unit_label)}
            </p>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price you pay the farmer (NLe per {n(buyModal.unit_size) > 0 ? (buyModal.unit_label || "bag") : "kg"})</label>
            <input type="number" min="0" step="any" value={buyPrice} onChange={(e) => setBuyPrice(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
            <p className="text-xs text-gray-500 mt-2">Total cost: {money(n(buyModal.unit_size) > 0 ? n(buyPrice) * n(buyModal.units) : n(buyPrice) * n(buyModal.net_weight_kg))}</p>
            <div className="flex gap-3 mt-5">
              <button onClick={handleBuy} disabled={buying} className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-semibold disabled:opacity-50">
                {buying ? "Buying..." : "Confirm purchase"}
              </button>
              <button onClick={() => setBuyModal(null)} className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {profitByCrop.length > 0 && (
        <div className="bg-white rounded-xl shadow p-4 mb-6">
          <h3 className="font-bold text-gray-800 mb-3">📈 Profit by Crop</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {profitByCrop.map((c, i) => {
              const cost = n(pick(c, "total_cost"));
              const rev = n(pick(c, "total_revenue"));
              const prof = n(pick(c, "total_profit", "profit"));
              const margin = rev > 0 && cost > 0 ? (prof / cost) * 100 : 0;
              return (
                <div key={i} className="bg-gray-50 rounded-lg p-3">
                  <p className="font-semibold text-gray-800">{c.crop_type || "Crop not recorded"}</p>
                  <p className="text-xs text-gray-500">{kgFmt(c.total_kg)} · cost {money(cost)}</p>
                  <p className={`font-bold ${prof >= 0 ? "text-green-600" : "text-red-600"}`}>{money(prof)}</p>
                  <p className="text-xs text-gray-500">
                    {rev > 0 ? `${margin.toFixed(1)}% margin` : "No sales yet"}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center flex-wrap gap-2">
          <div>
            <h3 className="font-bold text-gray-800">📦 Company Inventory</h3>
            <p className="text-xs text-gray-500">
              {stockFailed ? `${totalItems} items (list unavailable)` : `${stock.length} items`}
            </p>
          </div>
          <div className="flex gap-2">
            <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full">{inStockCount} In Stock</span>
            <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">{soldCount} Sold</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50">
              <tr>
                {["Crop", "Weight", "Buy Price", "Total Cost", "Status", "Sell Price", "Profit", "Action"].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stock.map((item) => (
                <tr key={item.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{item.crop_type || "Not recorded"} {item.variety || ""}</td>
                  <td className="px-4 py-3">{kgFmt(item.net_weight_kg)}</td>
                  <td className="px-4 py-3">{money(item.purchase_price_per_kg)}</td>
                  <td className="px-4 py-3">{money(item.total_purchase_cost)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      item.status === "in_stock" ? "bg-blue-100 text-blue-700" : item.status === "sold" ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"
                    }`}>
                      {item.status === "in_stock" ? "In Stock" : item.status === "sold" ? "SOLD" : "Reserved"}
                    </span>
                  </td>
                  <td className="px-4 py-3">{item.selling_price_per_kg ? money(item.selling_price_per_kg) : "-"}</td>
                  <td className="px-4 py-3 font-bold">
                    {item.profit_loss !== null && item.profit_loss !== undefined ? (
                      <span className={n(item.profit_loss) >= 0 ? "text-green-600" : "text-red-600"}>{money(item.profit_loss)}</span>
                    ) : "-"}
                  </td>
                  <td className="px-4 py-3">
                    {item.status === "in_stock" && (
                      <button onClick={() => openSellModal(item)} className="bg-green-600 text-white text-xs px-3 py-1 rounded-lg hover:bg-green-700">
                        Sell Now
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {stock.length === 0 && !stockFailed && (
          <div className="text-center p-12 text-gray-500">No stock yet. Purchase crop from farmers to start trading.</div>
        )}
      </div>

      {sellModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="font-bold text-lg mb-2">Sell {sellModal.crop_type || "stock"}</h3>
            <p className="text-sm text-gray-500 mb-4">
              {kgFmt(sellModal.net_weight_kg)} | Bought at {money(sellModal.purchase_price_per_kg)}/kg
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Buyer</label>
                <select value={selectedBuyer} onChange={(e) => setSelectedBuyer(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-lg">
                  {buyers.length === 0 && <option value="">No active buyers</option>}
                  {buyers.map((b: any) => (
                    <option key={b.id} value={b.id}>{b.company_name} ({b.buyer_type})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price per kg (NLe)</label>
                <input type="number" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-lg" />
                <p className="text-xs text-gray-500 mt-1">Suggested: {money(n(sellModal.purchase_price_per_kg) * 1.2)} (20% margin)</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-600">
                  Projected profit: <span className="font-bold text-green-600">{money(projected)}</span>
                </p>
              </div>
              <div className="flex gap-3 mt-4">
                <button onClick={handleSell} disabled={selling} className="flex-1 bg-green-600 text-white py-2 rounded-lg font-semibold disabled:opacity-50">
                  {selling ? "Selling..." : "Confirm Sale"}
                </button>
                <button onClick={() => setSellModal(null)} className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
