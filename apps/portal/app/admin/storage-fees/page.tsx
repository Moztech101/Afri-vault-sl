"use client";

import { useEffect, useMemo, useState } from "react";
import { nle } from "@/lib/currency";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const RATE = 0.1; // NLe per kg per month (the server decides the real rate)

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

const money = (v: any) => nle(v);
const kg = (v: any) => `${(Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 1 })} kg`;
const fmtDate = (d: any) => {
  const t = new Date(d);
  return isNaN(t.getTime()) ? "-" : t.toLocaleDateString();
};
const farmerName = (f: any) =>
  pick(f, "full_name", "fullName") || `${f?.firstName || ""} ${f?.lastName || ""}`.trim() || "";

export default function StorageFeesPage() {
  const [fees, setFees] = useState<any[]>([]);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [whFilter, setWhFilter] = useState("all");

  const fetchData = async () => {
    const [f, fa, wh] = await Promise.all([
      fetchList(`${API_URL}/storage-fees`),
      fetchList(`${API_URL}/farmers`),
      fetchList(`${API_URL}/warehouses`),
    ]);
    let r = await fetchList(`${API_URL}/review/receipts`, { "x-admin-id": adminId() });
    if (r.length === 0) r = await fetchList(`${API_URL}/intake-receipts`);
    setFees(f);
    setFarmers(fa);
    setWarehouses(wh);
    setReceipts(r);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const whName = (id: any, direct?: any) => {
    if (direct) return String(direct);
    if (!id) return "Not assigned";
    const w = warehouses.find((x) => String(x.id) === String(id));
    return String(pick(w, "warehouse_name", "name") || String(id).slice(0, 8));
  };

  const rows = useMemo(() => {
    return fees.map((fee) => {
      const receiptId = pick(fee, "receipt_id", "intake_receipt_id", "receiptId");
      const rec = receipts.find((r) => String(r.id) === String(receiptId));
      const farmerId = pick(fee, "farmer_id", "farmerId") ?? rec?.farmer_id;
      const fm = farmers.find((x) => String(x.id) === String(farmerId));
      const warehouseId = pick(fee, "warehouse_id") ?? rec?.warehouse_id;
      const status = String(fee.status || "").toLowerCase();
      return {
        id: fee.id,
        receiptId: receiptId ? String(receiptId) : "",
        date: pick(fee, "created_at", "createdAt"),
        farmer: String(pick(fee, "farmer_name") || farmerName(fm) || pick(rec, "farmer_name") || (farmerId ? String(farmerId).slice(0, 8) : "-")),
        receiptNo: String(pick(rec, "receipt_number", "receiptNumber") || pick(fee, "receipt_number") || (receiptId ? String(receiptId).slice(0, 8) : "-")),
        warehouse: whName(warehouseId, pick(fee, "warehouse_name") || pick(rec, "warehouse_name")),
        weight: Number(pick(fee, "net_weight_kg", "weight_kg") ?? rec?.net_weight_kg) || 0,
        rate: Number(pick(fee, "fee_per_kg_per_month")) || RATE,
        months: pick(fee, "months_stored"),
        total: Number(pick(fee, "total_fee", "amount")) || 0,
        paid: status === "paid",
      };
    });
  }, [fees, receipts, farmers, warehouses]);

  const warehouseNames = useMemo(() => Array.from(new Set(rows.map((r) => r.warehouse))).sort(), [rows]);

  const shown = rows.filter(
    (r) =>
      (statusFilter === "all" || (statusFilter === "paid" ? r.paid : !r.paid)) &&
      (whFilter === "all" || r.warehouse === whFilter)
  );

  const totalFees = rows.reduce((s, r) => s + r.total, 0);
  const due = rows.filter((r) => !r.paid).reduce((s, r) => s + r.total, 0);
  const paid = rows.filter((r) => r.paid).reduce((s, r) => s + r.total, 0);

  // Receipts with no fee row yet, with a rough estimate
  const billed = new Set(rows.map((r) => r.receiptId).filter(Boolean));
  const unbilled = receipts.filter((r) => !billed.has(String(r.id)));
  const estimate = unbilled.reduce((s, r) => {
    const weight = Number(pick(r, "net_weight_kg", "netWeightKg")) || 0;
    const days = (Date.now() - new Date(pick(r, "created_at", "createdAt") || Date.now()).getTime()) / 86400000;
    return s + weight * RATE * Math.max(1, Math.ceil(days / 30));
  }, 0);

  const markAsPaid = async (receiptId: string) => {
    if (!receiptId) return alert("This fee has no receipt linked.");
    if (!confirm("Mark this storage fee as paid?")) return;
    try {
      const res = await fetch(`${API_URL}/storage-fees/pay/${receiptId}`, { method: "POST" });
      if (res.ok) await fetchData();
      else alert("Failed to mark as paid");
    } catch {
      alert("Network error");
    }
  };

  const recalculateFees = async () => {
    setRecalculating(true);
    try {
      const res = await fetch(`${API_URL}/storage-fees/recalculate`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      alert(data?.message || "Done");
      await fetchData();
    } catch {
      alert("Failed to recalculate");
    } finally {
      setRecalculating(false);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-center gap-3 flex-wrap mb-2">
        <h1 className="text-2xl font-bold text-gray-800">🏭 Storage Fees</h1>
        <button onClick={recalculateFees} disabled={recalculating} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">
          {recalculating ? "Recalculating..." : "🔄 Recalculate Fees"}
        </button>
      </div>
      <p className="text-gray-500 mb-6">Revenue from warehouse storage. A fee is created automatically for every receipt (admin or Agent app).</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 rounded-xl p-4 text-center">
          <p className="text-xs text-blue-600 font-medium">Total billed</p>
          <p className="text-lg font-bold text-blue-800">{money(totalFees)}</p>
        </div>
        <div className="bg-orange-50 rounded-xl p-4 text-center">
          <p className="text-xs text-orange-600 font-medium">Due</p>
          <p className="text-lg font-bold text-orange-800">{money(due)}</p>
        </div>
        <div className="bg-green-50 rounded-xl p-4 text-center">
          <p className="text-xs text-green-600 font-medium">Paid</p>
          <p className="text-lg font-bold text-green-800">{money(paid)}</p>
        </div>
        <div className="bg-purple-50 rounded-xl p-4 text-center">
          <p className="text-xs text-purple-600 font-medium">Receipts / billed</p>
          <p className="text-lg font-bold text-purple-800">{receipts.length} / {rows.length}</p>
        </div>
      </div>

      {unbilled.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 text-sm text-amber-900">
          <b>{unbilled.length} receipt(s) have no storage fee yet.</b> Estimated about {money(estimate)} if billed today.
          Tap <b>Recalculate Fees</b> to create them.
        </div>
      )}

      <div className="flex gap-2 mb-3 flex-wrap">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
          <option value="all">All statuses</option>
          <option value="due">Due</option>
          <option value="paid">Paid</option>
        </select>
        <select value={whFilter} onChange={(e) => setWhFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
          <option value="all">All warehouses</option>
          {warehouseNames.map((w) => (
            <option key={w} value={w}>{w}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              {["Date", "Farmer", "Receipt", "Warehouse", "Weight", "Rate", "Months", "Total Fee", "Status", "Action"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3">{fmtDate(r.date)}</td>
                <td className="px-4 py-3 font-medium">{r.farmer}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.receiptNo}</td>
                <td className="px-4 py-3">{r.warehouse}</td>
                <td className="px-4 py-3">{kg(r.weight)}</td>
                <td className="px-4 py-3">{money(r.rate)}/kg/month</td>
                <td className="px-4 py-3">{r.months ?? "-"}</td>
                <td className="px-4 py-3 font-bold text-orange-600">{money(r.total)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${r.paid ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"}`}>
                    {r.paid ? "Paid" : "Due"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {!r.paid && (
                    <button onClick={() => markAsPaid(r.receiptId)} className="bg-green-600 text-white text-xs px-3 py-1 rounded-lg">
                      Mark Paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="text-center p-10 text-gray-500">No storage fees match.</p>}
      </div>
    </div>
  );
}
