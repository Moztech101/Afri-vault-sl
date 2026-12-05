"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

// Return the first field that has a value
const pick = (o: any, ...keys: string[]) => {
  for (const k of keys) {
    if (o && o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k];
  }
  return undefined;
};

async function getList(url: string): Promise<any[]> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

const money = (v: any) => `Le ${Math.round(Number(v) || 0).toLocaleString()}`;
const fmtDate = (d: any) => {
  const t = new Date(d);
  return isNaN(t.getTime()) ? "-" : t.toLocaleDateString();
};

function farmerName(f: any): string {
  if (!f) return "";
  return (
    pick(f, "full_name", "fullName") ||
    `${f.firstName || ""} ${f.lastName || ""}`.trim() ||
    ""
  );
}

export default function AdminPayments() {
  const [payments, setPayments] = useState<any[]>([]);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("all");

  const load = async () => {
    const [p, f] = await Promise.all([getList(`${API_URL}/payments`), getList(`${API_URL}/farmers`)]);
    setPayments(p);
    setFarmers(f);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const rows = useMemo(() => {
    return payments
      .map((p) => {
        const fid = pick(p, "farmer_id", "farmerId");
        const f = farmers.find((x) => String(x.id) === String(fid));
        const name = pick(p, "farmer_name", "farmerName") || farmerName(f) || (fid ? String(fid).slice(0, 8) : "-");
        return {
          id: p.id,
          date: pick(p, "created_at", "createdAt", "payment_date", "paid_at"),
          farmer: name as string,
          amount: Number(pick(p, "amount_paid", "amountPaid", "amount", "paid_amount", "total_amount")) || 0,
          method: String(pick(p, "payment_method", "paymentMethod", "method") || "-"),
          type: pick(p, "payment_type", "type", "purpose") as string | undefined,
          by: String(pick(p, "processed_by", "processedBy", "created_by") || "-"),
          notes: String(pick(p, "notes", "note", "reference") || "-"),
        };
      })
      .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
  }, [payments, farmers]);

  const methods = useMemo(() => Array.from(new Set(rows.map((r) => r.method).filter((m) => m !== "-"))).sort(), [rows]);
  const hasType = rows.some((r) => r.type);

  const q = search.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      (method === "all" || r.method === method) &&
      (!q || `${r.farmer} ${r.notes} ${r.by} ${r.type || ""}`.toLowerCase().includes(q))
  );

  const total = shown.reduce((s, r) => s + r.amount, 0);
  const now = new Date();
  const thisMonth = shown
    .filter((r) => {
      const d = new Date(r.date || 0);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((s, r) => s + r.amount, 0);

  const exportCsv = () => {
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      ["Date", "Farmer", "Amount", "Method", "Processed by", "Notes"].map(esc).join(","),
      ...shown.map((r) => [fmtDate(r.date), r.farmer, r.amount, r.method, r.by, r.notes].map(esc).join(",")),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-center gap-3 flex-wrap mb-4">
        <h1 className="text-2xl font-bold text-gray-800">💵 Payment History</h1>
        <div className="flex gap-2">
          <button onClick={load} className="text-sm bg-gray-100 px-3 py-2 rounded-lg">🔄 Refresh</button>
          <button onClick={exportCsv} className="text-sm bg-green-600 text-white px-3 py-2 rounded-lg">⬇ Export CSV</button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-green-50 rounded-xl p-3 text-center">
          <p className="text-xs text-green-600">Total shown</p>
          <p className="font-bold text-green-800">{money(total)}</p>
        </div>
        <div className="bg-blue-50 rounded-xl p-3 text-center">
          <p className="text-xs text-blue-600">This month</p>
          <p className="font-bold text-blue-800">{money(thisMonth)}</p>
        </div>
        <div className="bg-purple-50 rounded-xl p-3 text-center">
          <p className="text-xs text-purple-600">Payments</p>
          <p className="font-bold text-purple-800">{shown.length}</p>
        </div>
      </div>

      <div className="flex gap-2 mb-3 flex-wrap">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search farmer, notes..." className="px-3 py-2 border rounded-lg text-sm flex-1 min-w-[180px]" />
        <select value={method} onChange={(e) => setMethod(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
          <option value="all">All methods</option>
          {methods.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">Date</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Farmer</th>
              {hasType && <th className="px-4 py-3 font-semibold text-gray-600">Type</th>}
              <th className="px-4 py-3 font-semibold text-gray-600">Amount</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Method</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Processed By</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Notes</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3">{fmtDate(r.date)}</td>
                <td className="px-4 py-3 font-medium">{r.farmer}</td>
                {hasType && <td className="px-4 py-3">{r.type || "-"}</td>}
                <td className="px-4 py-3 font-bold text-green-600">{money(r.amount)}</td>
                <td className="px-4 py-3">{r.method}</td>
                <td className="px-4 py-3">{r.by}</td>
                <td className="px-4 py-3 text-gray-500">{r.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="text-center text-gray-500 p-10">No payments found.</p>}
      </div>

      {payments.length > 0 && (
        <details className="mt-4 text-xs text-gray-500">
          <summary className="cursor-pointer">Data fields detected (for troubleshooting)</summary>
          <p className="mt-1 break-words">{Object.keys(payments[0]).join(", ")}</p>
        </details>
      )}
    </div>
  );
}
