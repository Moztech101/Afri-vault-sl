"use client";

import { nle } from "@/lib/currency";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ReceiptQR from "@/app/_components/ReceiptQR";
import { receiptUrl } from "@/lib/receipt";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const TOKEN_KEY = "agri_farmer_token";

const fmtNum = (n: any) => (n == null || n === "" ? "-" : Number(n).toLocaleString());
const fmtDate = (d: any) => (d ? new Date(d).toLocaleDateString() : "-");

const bagText = (r: any) => (r && Number(r.units) > 0 ? `${Number(r.units)} ${r.unit_label || "bag"}${Number(r.units) === 1 ? "" : "s"} × ${Number(r.unit_size)} ${/batta/i.test(String(r.unit_label || "")) ? "L" : "kg"}` : "");

const STAGE: any = {
  in_warehouse: { text: "Stored in warehouse", cls: "bg-gray-100 text-gray-600" },
  bought: { text: "Bought by AgriVault", cls: "bg-blue-100 text-blue-700" },
  listed: { text: "On the marketplace", cls: "bg-green-100 text-green-700" },
  sold: { text: "Sold", cls: "bg-purple-100 text-purple-700" },
};

export default function FarmerReceipts() {
  const router = useRouter();
  const [farmer, setFarmer] = useState<any>(null);
  const [needPin, setNeedPin] = useState(false);
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const [zoom, setZoom] = useState<string | null>(null);

  const getToken = () => {
    try {
      return localStorage.getItem(TOKEN_KEY) || "";
    } catch {
      return "";
    }
  };

  const loadReceipts = useCallback(async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/review/farmer/receipts`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401 || res.status === 403) {
        try { localStorage.removeItem(TOKEN_KEY); } catch {}
        setNeedPin(true);
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      setReceipts(Array.isArray(data) ? data : []);
      setNeedPin(false);
      setError("");
    } catch {
      setError("Could not load your receipts. Check your connection and try again.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let f: any = null;
    try {
      f = JSON.parse(localStorage.getItem("agri_farmer") || "null");
    } catch {}
    if (!f) {
      router.push("/farmer/login");
      return;
    }
    setFarmer(f);
    setPhone(f.phone || "");
    const t = getToken();
    if (t) loadReceipts(t);
    else {
      setNeedPin(true);
      setLoading(false);
    }
  }, [router, loadReceipts]);

  const confirmPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/review/farmer/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, pin }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Invalid phone or PIN");
        setLoading(false);
        return;
      }
      try { localStorage.setItem(TOKEN_KEY, data.token); } catch {}
      setPin("");
      await loadReceipts(data.token);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  const toggle = async (r: any) => {
    if (openId === r.id) return setOpenId(null);
    setOpenId(r.id);
    if (photos[r.id] || !r.photo_count) return;
    try {
      const res = await fetch(`${API_URL}/review/farmer/receipts/${r.id}/photos`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      setPhotos((p) => ({ ...p, [r.id]: Array.isArray(data?.images) ? data.images : [] }));
    } catch {
      setPhotos((p) => ({ ...p, [r.id]: [] }));
    }
  };

    // If the dashboard sent us here with ?open=<receipt id>, open that receipt
  useEffect(() => {
    if (!receipts.length) return;
    try {
      const want = new URLSearchParams(window.location.search).get("open");
      const hit = receipts.find((x) => String(x.id) === want);
      if (hit && openId !== hit.id) toggle(hit);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipts]);

  const share = async (r: any) => {
    const url = receiptUrl(r.verify_code);
    try {
      if (navigator.share) await navigator.share({ title: "AgriVault receipt", text: `Receipt ${r.receipt_number}`, url });
      else {
        await navigator.clipboard.writeText(url);
        alert("Receipt link copied");
      }
    } catch {}
  };

  const name = farmer?.fullName || farmer?.full_name || farmer?.name || "";

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-green-700 text-white p-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <Link href="/farmer/dashboard" className="text-lg">←</Link>
          <div>
            <h1 className="font-bold">My Receipts</h1>
            {name && <p className="text-xs text-green-200">{name}</p>}
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-3">
        {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm">{error}</div>}

        {needPin && (
          <form onSubmit={confirmPin} className="bg-white rounded-xl shadow p-5 space-y-3">
            <p className="font-bold text-gray-800">Confirm your PIN</p>
            <p className="text-xs text-gray-500">To keep your receipts private, enter your PIN once. You will not be asked again for 14 days.</p>
            <input
              type="tel"
              required
              placeholder="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl"
            />
            <input
              type="password"
              inputMode="numeric"
              required
              placeholder="PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl"
            />
            <button type="submit" className="w-full bg-green-600 text-white py-3 rounded-xl font-bold">View my receipts</button>
          </form>
        )}

        {loading && !needPin && <p className="text-center text-gray-500 py-8 text-sm">Loading...</p>}

        {!loading && !needPin && receipts.length === 0 && !error && (
          <p className="text-center text-gray-500 py-8 text-sm">You have no receipts yet.</p>
        )}

        {!needPin &&
          receipts.map((r) => (
            <div key={r.id} className="bg-white rounded-xl shadow overflow-hidden">
              <button onClick={() => toggle(r)} className="w-full text-left p-4">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-bold text-gray-800">{r.crop_type ?? "Crop"}{r.variety ? ` (${r.variety})` : ""}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{bagText(r) ? `${bagText(r)} = ` : ""}{fmtNum(r.net_weight_kg)} {/batta/i.test(String(r.unit_label || "")) ? "L" : "kg"} · {fmtDate(r.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-700 text-sm">{nle(r.total_value)}</p>
                    <p className="text-[11px] text-green-600">{openId === r.id ? "Hide ▲" : "View ▼"}</p>
                  </div>
                </div>
              </button>

              {openId === r.id && (
                <div className="border-t p-4 bg-gray-50 space-y-4">
                  <div className="text-sm space-y-1.5">
                    <p className="font-mono text-xs text-gray-500">{r.receipt_number}</p>
                    {STAGE[r.stage] && <p><span className="text-gray-500">Status:</span> <span className={`text-xs px-2 py-0.5 rounded-full ${STAGE[r.stage].cls}`}>{STAGE[r.stage].text}</span></p>}
                    <p><span className="text-gray-500">{Number(r.units) > 0 ? `Price per ${r.unit_label || "bag"}:` : "Price per kg:"}</span> {Number(r.units) > 0 ? nle(r.price_per_unit) : nle(r.price_per_kg)}</p>
                    <p><span className="text-gray-500">Grade:</span> {r.quality_grade ?? "-"}</p>
                    <p><span className="text-gray-500">Moisture:</span> {r.moisture_level ? `${r.moisture_level}%` : "-"}</p>
                    <p><span className="text-gray-500">Warehouse:</span> {r.warehouse_name ?? "-"}</p>
                    {r.notes && <p><span className="text-gray-500">Notes:</span> {r.notes}</p>}
                  </div>

                  {r.verify_code && (
                    <div className="flex flex-col items-center gap-2">
                      <ReceiptQR code={r.verify_code} size={170} />
                      <p className="text-[11px] text-gray-500 text-center">Show this QR code as proof. Anyone can scan it to check it is real.</p>
                      <div className="flex gap-2">
                        <a href={`/r/${r.verify_code}`} target="_blank" rel="noreferrer" className="text-xs bg-green-600 text-white px-4 py-2 rounded-lg">Printable receipt</a>
                        <button onClick={() => share(r)} className="text-xs bg-gray-200 text-gray-700 px-4 py-2 rounded-lg">Share</button>
                      </div>
                    </div>
                  )}

                  {r.photo_count > 0 && (
                    <div>
                      <p className="text-xs font-medium text-gray-600 mb-2">Photos of my produce</p>
                      {photos[r.id] ? (
                        <div className="flex gap-2 flex-wrap">
                          {photos[r.id].map((src, i) => (
                            <img key={i} src={src} alt="Produce" onClick={() => setZoom(src)} className="w-20 h-20 object-cover rounded-lg border cursor-zoom-in" />
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500">Loading photos...</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
      </div>

      {zoom && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setZoom(null)}>
          <img src={zoom} alt="Produce" className="max-w-full max-h-[90vh] object-contain rounded-lg" />
        </div>
      )}
    </div>
  );
}
