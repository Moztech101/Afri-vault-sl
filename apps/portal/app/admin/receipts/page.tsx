"use client";

import { nle } from "@/lib/currency";
import { Fragment, useEffect, useMemo, useState } from "react";
import ReceiptQR from "@/app/_components/ReceiptQR";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

function authHeaders(): Record<string, string> {
  let id = "";
  try {
    id = JSON.parse(localStorage.getItem("agri_admin") || "{}").id || "";
  } catch {}
  return { "x-admin-id": id };
}

const fmtNum = (n: any) => (n == null || n === "" ? "-" : Number(n).toLocaleString());
const fmtDate = (d: any) => (d ? new Date(d).toLocaleDateString() : "-");

const bagText = (r: any) => (r && Number(r.units) > 0 ? `${Number(r.units)} ${r.unit_label || "bag"}${Number(r.units) === 1 ? "" : "s"} × ${Number(r.unit_size)} ${/batta/i.test(String(r.unit_label || "")) ? "L" : "kg"}` : "");

export default function AdminReceipts() {
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const [zoom, setZoom] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/review/receipts`, { headers: authHeaders() });
        if (!res.ok) setError("Could not load receipts. Please sign in again.");
        else {
          const data = await res.json();
          setReceipts(Array.isArray(data) ? data : []);
        }
      } catch {
        setError("Network error. Please try again.");
      }
      setLoading(false);
    })();
  }, []);

  const toggle = async (r: any) => {
    if (openId === r.id) return setOpenId(null);
    setOpenId(r.id);
    if (photos[r.id] || !r.photo_count) return;
    try {
      const res = await fetch(`${API_URL}/review/receipts/${r.id}`, { headers: authHeaders() });
      const data = await res.json();
      setPhotos((p) => ({ ...p, [r.id]: Array.isArray(data?.images) ? data.images : [] }));
    } catch {
      setPhotos((p) => ({ ...p, [r.id]: [] }));
    }
  };

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return receipts;
    return receipts.filter((r) =>
      [r.receipt_number, r.farmer_name, r.farmer_phone, r.crop_type, r.agent_name, r.warehouse_name].some((v) =>
        String(v ?? "").toLowerCase().includes(q),
      ),
    );
  }, [receipts, search]);

  const totalKg = shown.reduce((s, r) => s + (Number(r.net_weight_kg) || 0), 0);
  const totalValue = shown.reduce((s, r) => s + (Number(r.total_value) || 0), 0);

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800">Intake Receipts</h1>
      <p className="text-sm text-gray-500 mb-4">
        {shown.length} receipts · {fmtNum(totalKg)} kg · {nle(totalValue)}
      </p>

      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

      <input
        placeholder="Search by receipt, farmer, phone, crop, agent or warehouse"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-md px-3 py-2.5 border border-gray-200 rounded-lg mb-4"
      />

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">Receipt</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Farmer</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Crop</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Weight (kg)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Value (NLe)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Grade</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Warehouse</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Agent</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Date</th>
              <th className="px-4 py-3 font-semibold text-gray-600"></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <Fragment key={r.id}>
                <tr className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs">{r.receipt_number ?? "-"}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.farmer_name ?? "Unknown farmer"}</div>
                    <div className="text-xs text-gray-500">{r.farmer_phone ?? ""}</div>
                  </td>
                  <td className="px-4 py-3">{r.crop_type ?? "-"}{r.variety ? ` (${r.variety})` : ""}</td>
                  <td className="px-4 py-3">{fmtNum(r.net_weight_kg)}{bagText(r) && <div className="text-xs text-gray-500">{bagText(r)}</div>}</td>
                  <td className="px-4 py-3">{fmtNum(r.total_value)}</td>
                  <td className="px-4 py-3">{r.quality_grade ?? "-"}</td>
                  <td className="px-4 py-3">{r.warehouse_name ?? "-"}</td>
                  <td className="px-4 py-3">{r.agent_name ?? "Office"}</td>
                  <td className="px-4 py-3">{fmtDate(r.created_at)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggle(r)} className="text-xs bg-green-50 text-green-700 px-3 py-1 rounded-lg whitespace-nowrap">
                      {openId === r.id ? "Hide" : `Details${r.photo_count ? ` · ${r.photo_count} 📷` : ""}`}
                    </button>
                  </td>
                </tr>
                {openId === r.id && (
                  <tr className="bg-gray-50">
                    <td colSpan={10} className="px-4 py-4">
                      <div className="text-sm text-gray-700 mb-3 space-y-1">
                        <p>Moisture: {r.moisture_level ? `${r.moisture_level}%` : "-"} · {Number(r.units) > 0 ? `Price per ${r.unit_label || "bag"}: ${nle(r.price_per_unit)}` : `Price per kg: ${nle(r.price_per_kg)}`}</p>
                        {r.notes && <p>Notes: {r.notes}</p>}
                      </div>
                      {r.verify_code && (
                        <div className="flex items-center gap-4 mb-4">
                          <ReceiptQR code={r.verify_code} size={110} />
                          <a href={`/r/${r.verify_code}`} target="_blank" rel="noreferrer" className="text-xs bg-green-600 text-white px-4 py-2 rounded-lg">
                            Open printable receipt ↗
                          </a>
                        </div>
                      )}
                      {r.photo_count ? (
                        photos[r.id] ? (
                          <div className="flex gap-3 flex-wrap">
                            {photos[r.id].map((src, i) => (
                              <img key={i} src={src} alt="Crop" onClick={() => setZoom(src)} className="w-28 h-28 object-cover rounded-lg border cursor-zoom-in" />
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-500">Loading photos...</p>
                        )
                      ) : (
                        <p className="text-xs text-gray-500">No crop photos on this receipt.</p>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {shown.length === 0 && !error && <div className="text-center p-12 text-gray-500">No receipts found.</div>}

      {zoom && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setZoom(null)}>
          <img src={zoom} alt="Crop" className="max-w-full max-h-[90vh] object-contain rounded-lg" />
        </div>
      )}
    </div>
  );
}
