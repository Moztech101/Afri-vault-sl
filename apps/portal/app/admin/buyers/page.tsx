"use client";

import { Fragment, useEffect, useMemo, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

function authHeaders(json = false): Record<string, string> {
  let id = "";
  try {
    id = JSON.parse(localStorage.getItem("agri_admin") || "{}").id || "";
  } catch {}
  return json ? { "Content-Type": "application/json", "x-admin-id": id } : { "x-admin-id": id };
}

const fmtNum = (n: any) => (n == null || n === "" ? "-" : Number(n).toLocaleString());
const fmtDate = (d: any) => (d ? new Date(d).toLocaleDateString() : "-");

const badge = (s: string) => {
  const v = String(s || "").toLowerCase();
  if (v === "active") return "bg-green-100 text-green-700";
  if (v === "suspended") return "bg-red-100 text-red-700";
  return "bg-yellow-100 text-yellow-800";
};

export default function AdminBuyers() {
  const [buyers, setBuyers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [purchases, setPurchases] = useState<Record<string, any[]>>({});

  const load = async () => {
    try {
      const res = await fetch(`${API_URL}/review/buyer-accounts`, { headers: authHeaders() });
      if (!res.ok) setError("Could not load buyers. Please sign in again.");
      else {
        const data = await res.json();
        setBuyers(Array.isArray(data) ? data : []);
        setError("");
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (b: any) => {
    if (openId === b.id) return setOpenId(null);
    setOpenId(b.id);
    if (purchases[b.id]) return;
    try {
      const res = await fetch(`${API_URL}/review/buyer-accounts/${b.id}/purchases`, { headers: authHeaders() });
      const data = await res.json();
      setPurchases((p) => ({ ...p, [b.id]: Array.isArray(data) ? data : [] }));
    } catch {
      setPurchases((p) => ({ ...p, [b.id]: [] }));
    }
  };

  const setStatus = async (b: any, status: string) => {
    if (status === "suspended" && !confirm(`Suspend ${b.company_name || b.contact_person}? They will not be able to sign in.`)) return;
    try {
      const res = await fetch(`${API_URL}/review/buyer-accounts/${b.id}/status`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.message || "Could not change the status");
        return;
      }
      setError("");
    } catch {
      setError("Network error. Please try again.");
      return;
    }
    load();
  };

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return buyers;
    return buyers.filter((b) =>
      [b.company_name, b.contact_person, b.phone, b.email, b.location, b.buyer_type].some((v) =>
        String(v ?? "").toLowerCase().includes(q),
      ),
    );
  }, [buyers, search]);

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800">Buyer Accounts</h1>
      <p className="text-sm text-gray-500 mb-4">{buyers.length} registered buyers</p>

      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

      <input
        placeholder="Search by company, contact, phone, email or location"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-md px-3 py-2.5 border border-gray-200 rounded-lg mb-4"
      />

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">Company</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Contact</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Phone / Email</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Type</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Location</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Purchases</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Spent (NLe)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Status</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Registered</th>
              <th className="px-4 py-3 font-semibold text-gray-600"></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((b) => (
              <Fragment key={b.id}>
                <tr className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{b.company_name ?? "-"}</td>
                  <td className="px-4 py-3">{b.contact_person ?? "-"}</td>
                  <td className="px-4 py-3">
                    <div>{b.phone ?? "-"}</div>
                    <div className="text-xs text-gray-500">{b.email ?? ""}</div>
                  </td>
                  <td className="px-4 py-3">{b.buyer_type ?? "-"}</td>
                  <td className="px-4 py-3">{b.location ?? "-"}</td>
                  <td className="px-4 py-3">{b.purchase_count ?? 0}</td>
                  <td className="px-4 py-3">{fmtNum(b.total_spent)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge(b.status)}`}>{b.status ?? "pending"}</span>
                  </td>
                  <td className="px-4 py-3">{fmtDate(b.created_at)}</td>
                  <td className="px-4 py-3 space-x-2 whitespace-nowrap">
                    <button onClick={() => toggle(b)} className="text-xs bg-green-50 text-green-700 px-3 py-1 rounded-lg">
                      {openId === b.id ? "Hide" : "Purchases"}
                    </button>
                    {String(b.status).toLowerCase() === "active" ? (
                      <button onClick={() => setStatus(b, "suspended")} className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-lg">Suspend</button>
                    ) : (
                      <button onClick={() => setStatus(b, "active")} className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-lg">Activate</button>
                    )}
                  </td>
                </tr>

                {openId === b.id && (
                  <tr className="bg-gray-50">
                    <td colSpan={10} className="px-4 py-4">
                      {!purchases[b.id] ? (
                        <p className="text-xs text-gray-500">Loading...</p>
                      ) : purchases[b.id].length === 0 ? (
                        <p className="text-xs text-gray-500">This buyer has not made any purchases yet.</p>
                      ) : (
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="text-gray-500">
                              <th className="py-1 pr-3">Receipt</th>
                              <th className="py-1 pr-3">Crop</th>
                              <th className="py-1 pr-3">Qty (kg)</th>
                              <th className="py-1 pr-3">Total paid (NLe)</th>
                              <th className="py-1 pr-3">Status</th>
                              <th className="py-1 pr-3">Date</th>
                              <th className="py-1"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {purchases[b.id].map((p) => (
                              <tr key={p.id} className="border-t">
                                <td className="py-1.5 pr-3 font-mono">{p.receipt_number ?? "-"}</td>
                                <td className="py-1.5 pr-3">{p.crop_type ?? "-"}{p.variety ? ` (${p.variety})` : ""}</td>
                                <td className="py-1.5 pr-3">{fmtNum(p.quantity_kg)}</td>
                                <td className="py-1.5 pr-3">{fmtNum(p.total_paid)}</td>
                                <td className="py-1.5 pr-3">{p.status ?? "-"}</td>
                                <td className="py-1.5 pr-3">{fmtDate(p.created_at)}</td>
                                <td className="py-1.5">
                                  {p.verify_code && (
                                    <a href={`/r/${p.verify_code}`} target="_blank" rel="noreferrer" className="text-green-700 underline">QR receipt ↗</a>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {shown.length === 0 && !error && <div className="text-center p-12 text-gray-500">No buyers found.</div>}
    </div>
  );
}
