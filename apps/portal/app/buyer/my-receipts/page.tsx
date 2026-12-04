"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ReceiptQR from "@/app/_components/ReceiptQR";
import { receiptUrl } from "@/lib/receipt";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const TOKEN_KEY = "agri_buyer_receipts_token"; // its own key, so it never touches the login's token
const NAME_KEY = "agri_buyer_receipts_name";

const fmtNum = (n: any) => (n == null || n === "" ? "-" : Number(n).toLocaleString());
const fmtDate = (d: any) => (d ? new Date(d).toLocaleDateString() : "-");

export default function BuyerReceipts() {
  const [needLogin, setNeedLogin] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/review/buyer/purchases`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401 || res.status === 403) {
        try { localStorage.removeItem(TOKEN_KEY); } catch {}
        setNeedLogin(true);
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      setPurchases(Array.isArray(data) ? data : []);
      setNeedLogin(false);
      setError("");
    } catch {
      setError("Could not load your receipts. Check your connection and try again.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let t = "";
        try {
      t = localStorage.getItem(TOKEN_KEY) || "";
      setName(localStorage.getItem(NAME_KEY) || "");
      const b = JSON.parse(localStorage.getItem("agri_buyer") || "null");
      if (b) setIdentifier(b.email || b.phone || "");
    } catch {}
  }, [load]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/review/buyer/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Invalid email/phone or password");
        setLoading(false);
        return;
      }
      const label = data.buyer?.companyName || data.buyer?.contactPerson || "";
      try {
        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(NAME_KEY, label);
      } catch {}
      setName(label);
      setPassword("");
      await load(data.token);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  const signOut = () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(NAME_KEY);
    } catch {}
    setPurchases([]);
    setNeedLogin(true);
  };

  const share = async (p: any) => {
    const url = receiptUrl(p.verify_code);
    try {
      if (navigator.share) await navigator.share({ title: "AgriVault receipt", text: `Receipt ${p.receipt_number}`, url });
      else {
        await navigator.clipboard.writeText(url);
        alert("Receipt link copied");
      }
    } catch {}
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-green-700 text-white p-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/marketplace" className="text-lg">←</Link>
            <div>
              <h1 className="font-bold">My Purchase Receipts</h1>
              {name && <p className="text-xs text-green-200">{name}</p>}
            </div>
          </div>
          {!needLogin && <button onClick={signOut} className="text-xs bg-green-800 px-3 py-1 rounded-lg">Sign out</button>}
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-3">
        {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm">{error}</div>}

        {needLogin && (
          <form onSubmit={signIn} className="bg-white rounded-xl shadow p-5 space-y-3">
            <p className="font-bold text-gray-800">Sign in to see your receipts</p>
            <input
              required
              placeholder="Email or phone number"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl"
            />
            <input
              required
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl"
            />
            <button type="submit" className="w-full bg-green-600 text-white py-3 rounded-xl font-bold">Sign in</button>
          </form>
        )}

        {loading && !needLogin && <p className="text-center text-gray-500 py-8 text-sm">Loading...</p>}

        {!loading && !needLogin && purchases.length === 0 && !error && (
          <p className="text-center text-gray-500 py-8 text-sm">You have no purchases yet.</p>
        )}

        {!needLogin &&
          purchases.map((p) => (
            <div key={p.id} className="bg-white rounded-xl shadow overflow-hidden">
              <button onClick={() => setOpenId(openId === p.id ? null : p.id)} className="w-full text-left p-4">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-bold text-gray-800">{p.crop_type ?? "Crop"}{p.variety ? ` (${p.variety})` : ""}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{fmtNum(p.quantity_kg)} kg · {fmtDate(p.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-700 text-sm">Le {fmtNum(p.total_paid)}</p>
                    <p className="text-[11px] text-green-600">{openId === p.id ? "Hide ▲" : "View ▼"}</p>
                  </div>
                </div>
              </button>

              {openId === p.id && (
                <div className="border-t p-4 bg-gray-50 space-y-4">
                  <div className="text-sm space-y-1.5">
                    <p className="font-mono text-xs text-gray-500">{p.receipt_number}</p>
                    <p><span className="text-gray-500">Price per kg:</span> Le {fmtNum(p.price_per_kg)}</p>
                    <p><span className="text-gray-500">Subtotal:</span> Le {fmtNum(p.subtotal)}</p>
                    <p><span className="text-gray-500">Total paid:</span> Le {fmtNum(p.total_paid)}</p>
                    <p><span className="text-gray-500">Status:</span> {p.status ?? "-"}</p>
                    {p.paid_at && <p><span className="text-gray-500">Paid on:</span> {fmtDate(p.paid_at)}</p>}
                  </div>

                  {p.verify_code && (
                    <div className="flex flex-col items-center gap-2">
                      <ReceiptQR code={p.verify_code} size={170} />
                      <p className="text-[11px] text-gray-500 text-center">Show this QR code at the warehouse as proof of purchase.</p>
                      <div className="flex gap-2">
                        <a href={`/r/${p.verify_code}`} target="_blank" rel="noreferrer" className="text-xs bg-green-600 text-white px-4 py-2 rounded-lg">Printable receipt</a>
                        <button onClick={() => share(p)} className="text-xs bg-gray-200 text-gray-700 px-4 py-2 rounded-lg">Share</button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}
