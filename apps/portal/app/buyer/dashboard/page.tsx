"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ReceiptQR from "@/app/_components/ReceiptQR";
import { nle } from "@/lib/currency";
import { plural } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const HOLD_HOURS = 48;

const emptyList: any[] = [];
const nothing: any = null;
const n = (v: any) => Number(v) || 0;

// "20 big bags × 50 kg" for bagged orders, "1,000 kg" for older orders
function quantityText(p: any) {
  if (p.units && p.unit_size) {
    const unit = p.unit_label === "batta" ? "L" : "kg";
    return `${n(p.units).toLocaleString()} ${plural(p.unit_label || "bag", n(p.units))} × ${n(p.unit_size)} ${unit}`;
  }
  return `${n(p.quantity_kg).toLocaleString(undefined, { maximumFractionDigits: 1 })} kg`;
}

function statusInfo(p: any) {
  const s = String(p.status || "").toLowerCase();
  if (s === "completed") return { label: "Paid", cls: "bg-green-100 text-green-700" };
  if (s === "pending") return { label: "Waiting for payment", cls: "bg-yellow-100 text-yellow-700" };
  if (s === "expired") return { label: "Released (not paid in time)", cls: "bg-gray-100 text-gray-600" };
  if (s === "cancelled") return { label: "Cancelled", cls: "bg-gray-100 text-gray-600" };
  return { label: p.status || "Unknown", cls: "bg-gray-100 text-gray-600" };
}

function heldUntil(p: any) {
  const t = new Date(p.created_at).getTime() + HOLD_HOURS * 3600 * 1000;
  return new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function BuyerDashboard() {
  const router = useRouter();
  const [buyer, setBuyer] = useState(nothing);
  const [purchases, setPurchases] = useState(emptyList);
  const [loading, setLoading] = useState(true);
  const [openQr, setOpenQr] = useState(nothing);

  useEffect(() => {
    const stored = localStorage.getItem("agri_buyer");
    const token = localStorage.getItem("agri_buyer_token");
    if (!stored || !token) {
      router.push("/buyer/login");
      return;
    }
    let b: any;
    try {
      b = JSON.parse(stored);
    } catch {
      localStorage.removeItem("agri_buyer");
      localStorage.removeItem("agri_buyer_token");
      router.push("/buyer/login");
      return;
    }
    setBuyer(b);
    fetchPurchases(b.id);
  }, [router]);

  const fetchPurchases = async (buyerId: string) => {
    const merged: any[] = [];
    const seen: any = {};
    const add = (rows: any) => {
      if (!Array.isArray(rows)) return;
      rows.forEach((r: any) => {
        if (r && r.id && !seen[r.id]) {
          seen[r.id] = true;
          merged.push(r);
        }
      });
    };

    // Orders placed on the marketplace
    try {
      const res = await fetch(`${API_URL}/marketplace/my-orders/${buyerId}`, { cache: "no-store" });
      if (res.ok) add(await res.json());
    } catch (e) {
      console.error(e);
    }
    // Older purchases, if the older endpoint still has any
    try {
      const res = await fetch(`${API_URL}/buyer-purchases/buyer/${buyerId}`, { cache: "no-store" });
      if (res.ok) add(await res.json());
    } catch (e) {
      console.error(e);
    }

    merged.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    setPurchases(merged);
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("agri_buyer");
    localStorage.removeItem("agri_buyer_token");
    try {
      localStorage.removeItem("agri_buyer_receipts_token");
      localStorage.removeItem("agri_buyer_receipts_name");
    } catch {}
    router.push("/buyer/login");
  };

  if (loading)
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  if (!buyer) return null;

  const paid = purchases.filter((p: any) => p.status === "completed");
  const waiting = purchases.filter((p: any) => p.status === "pending");
  const totalSpent = paid.reduce((sum: number, p: any) => sum + n(p.total_paid), 0);
  const waitingTotal = waiting.reduce((sum: number, p: any) => sum + n(p.total_paid), 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-green-700 text-white p-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-lg font-bold">AgriVault</h1>
            <p className="text-green-200 text-xs">Buyer Portal</p>
          </div>
          <div className="flex gap-3">
            <Link href="/marketplace" className="text-sm bg-green-600 px-3 py-1 rounded-lg">Browse</Link>
            <button onClick={handleLogout} className="text-sm bg-green-800 px-3 py-1 rounded-lg">Logout</button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="text-lg font-bold text-gray-800">🏪 Welcome, {buyer.companyName}</h2>
          <p className="text-gray-500 text-sm">{buyer.contactPerson} • {buyer.phone}</p>
        </div>

        {waiting.length > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-sm text-yellow-900">
            <p className="font-bold">
              ⏳ {waiting.length} order{waiting.length === 1 ? "" : "s"} waiting for payment ({nle(waitingTotal)})
            </p>
            <p className="mt-1">AgriVault will contact you to arrange payment and pickup. Unpaid orders are released after {HOLD_HOURS} hours.</p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-xs text-green-600 font-medium">Total paid</p>
            <p className="text-sm font-bold text-green-800">{nle(totalSpent)}</p>
          </div>
          <div className="bg-yellow-50 rounded-xl p-3 text-center">
            <p className="text-xs text-yellow-600 font-medium">Waiting for payment</p>
            <p className="text-sm font-bold text-yellow-800">{waiting.length}</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-3 text-center">
            <p className="text-xs text-blue-600 font-medium">All orders</p>
            <p className="text-sm font-bold text-blue-800">{purchases.length}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="font-bold text-gray-800">📋 My Orders & Receipts</h3>
            <p className="text-xs text-gray-500">{purchases.length} order{purchases.length !== 1 ? "s" : ""}</p>
          </div>

          {purchases.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">
              No orders yet. <Link href="/marketplace" className="text-green-700 underline">Browse the marketplace</Link>
            </div>
          ) : (
            <div className="divide-y">
              {purchases.map((p: any) => {
                const st = statusInfo(p);
                const isPaid = p.status === "completed";
                const isWaiting = p.status === "pending";
                return (
                  <div key={p.id} className="p-4 hover:bg-gray-50">
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <p className="font-semibold text-gray-800 text-sm">{p.crop_type} {p.variety || ""}</p>
                        <p className="text-xs text-gray-500">Receipt: {p.receipt_number}</p>
                        <p className="text-xs text-gray-500">Ordered {new Date(p.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-800 text-sm">{nle(p.total_paid)}</p>
                        <p className="text-xs text-gray-500">{quantityText(p)}</p>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                      <span>Subtotal: {nle(p.subtotal)}</span>
                      {n(p.commission_amount) > 0 && <span>Fee ({p.commission_percent}%): {nle(p.commission_amount)}</span>}
                      <span className={`px-2 py-0.5 rounded-full ${st.cls}`}>{st.label}</span>
                    </div>

                    <div className="mt-3 flex items-center gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700">✓ Ordered</span>
                      <span className="text-gray-300">—</span>
                      <span className={`px-2 py-0.5 rounded-full ${isPaid ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                        {isPaid ? "✓ Paid" : "Payment"}
                      </span>
                    </div>

                    {isWaiting && (
                      <p className="mt-2 text-xs text-yellow-800">Held for you until {heldUntil(p)}.</p>
                    )}

                    <div className="mt-3">
                      {isPaid && p.verify_code ? (
                        <button
                          onClick={() => setOpenQr(openQr === p.id ? null : p.id)}
                          className="text-xs bg-green-50 text-green-700 px-3 py-1.5 rounded-lg"
                        >
                          {openQr === p.id ? "Hide QR code" : "Show QR code"}
                        </button>
                      ) : isPaid ? (
                        <Link href="/buyer/my-receipts" className="text-xs text-green-700 underline">View receipt &amp; QR ›</Link>
                      ) : isWaiting ? (
                        <span className="text-xs text-gray-400">Your receipt and QR code appear here once payment is confirmed.</span>
                      ) : null}
                    </div>

                    {isPaid && openQr === p.id && p.verify_code && (
                      <div className="mt-3 flex flex-col items-center gap-2 bg-gray-50 rounded-xl p-4">
                        <ReceiptQR code={p.verify_code} size={170} />
                        <p className="text-[11px] text-gray-500 text-center">Show this QR code at the warehouse as proof of purchase. Anyone can scan it to check it is real.</p>
                        <a href={`/r/${p.verify_code}`} target="_blank" rel="noreferrer" className="text-xs bg-green-600 text-white px-4 py-2 rounded-lg">
                          Printable receipt
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="text-center text-xs text-gray-400 pb-6">
          <p>AgriVault Marketplace — Verified Farmer Produce</p>
        </div>
      </div>
    </div>
  );
}
