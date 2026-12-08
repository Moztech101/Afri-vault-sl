"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ReceiptQR from "@/app/_components/ReceiptQR";
import { nle } from "@/lib/currency";
import { plural, waLink } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const HOLD_HOURS = 48;

const emptyList: any[] = [];
const nothing: any = null;
const n = (v: any) => Number(v) || 0;
const SYMBOL: any = { SLE: "NLe", USD: "$", NGN: "₦", GHS: "GH₵", XOF: "CFA", GMD: "D", LRD: "L$", GNF: "FG", EUR: "€", GBP: "£" };
const money = (code: string, v: any) =>
  !code || code === "SLE" ? nle(v) : `${SYMBOL[code] || code} ${n(v).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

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
  const [loadError, setLoadError] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [refs, setRefs] = useState(nothing);
  const [refMsg, setRefMsg] = useState(nothing);
  const [view, setView] = useState("all");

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
    fetch(`${API_URL}/marketplace/config`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((c) => {
        if (c && c.contact && c.contact.whatsapp) setWhatsapp(c.contact.whatsapp);
      })
      .catch(() => {});
  }, [router]);

  const sendRef = async (group: string) => {
    const value = refs && refs[group] ? String(refs[group]).trim() : "";
    if (value.length < 3) return;
    setRefMsg(null);
    try {
      const token = localStorage.getItem("agri_buyer_receipts_token") || "";
      const res = await fetch(`${API_URL}/marketplace/orders/reference`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ orderGroup: group, reference: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) setRefMsg({ group, ok: false, text: "Please open the marketplace and place or confirm an order once to sign in, then try again." });
      else if (!res.ok) setRefMsg({ group, ok: false, text: data.message || "Could not save the reference." });
      else {
        setRefMsg({ group, ok: true, text: "Saved. AgriVault will confirm your payment shortly." });
        if (buyer) fetchPurchases(buyer.id);
      }
    } catch {
      setRefMsg({ group, ok: false, text: "Network error. Please try again." });
    }
  };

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
      else setLoadError("Could not load your marketplace orders (error " + res.status + "). Tap Refresh, or tell AgriVault.");
    } catch (e) {
      setLoadError("Could not reach the server. It may be waking up. Tap Refresh in a few seconds.");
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
  const isFirstOfGroup = (p: any) => {
    const first = purchases.find((x: any) => x.order_group === p.order_group && x.status === "pending");
    return !!first && first.id === p.id;
  };
  const groupPay = (g: string) =>
    purchases.filter((x: any) => x.order_group === g && x.status === "pending").reduce((sum: number, x: any) => sum + n(x.pay_amount), 0);
  const groupReceipts = (g: string) =>
    purchases.filter((x: any) => x.order_group === g).map((x: any) => x.receipt_number).join(", ");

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
            <Link href="/market-prices" className="text-sm bg-green-600 px-3 py-1 rounded-lg">Prices</Link>
            <button onClick={handleLogout} className="text-sm bg-green-800 px-3 py-1 rounded-lg">Logout</button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="text-lg font-bold text-gray-800">🏪 Welcome, {buyer.companyName}</h2>
          <p className="text-gray-500 text-sm">{buyer.contactPerson} • {buyer.phone}</p>
        </div>

        {loadError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm flex justify-between items-center gap-3">
            <span>{loadError}</span>
            <button onClick={() => { setLoadError(""); fetchPurchases(buyer.id); }} className="bg-red-600 text-white px-3 py-1 rounded-lg text-xs whitespace-nowrap">Refresh</button>
          </div>
        )}

        {waiting.length > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-sm text-yellow-900">
            <p className="font-bold">
              ⏳ {waiting.length} order{waiting.length === 1 ? "" : "s"} waiting for payment ({nle(waitingTotal)})
            </p>
            <p className="mt-1">Pay using the details under each order, then send your payment reference. Unpaid orders are released after {HOLD_HOURS} hours.</p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <button type="button" onClick={() => setView("paid")} className={`bg-green-50 rounded-xl p-3 text-center ${view === "paid" ? "ring-2 ring-green-500" : ""}`}>
            <p className="text-xs text-green-600 font-medium">Total paid</p>
            <p className="text-sm font-bold text-green-800">{nle(totalSpent)}</p>
          </button>
          <button type="button" onClick={() => setView("waiting")} className={`bg-yellow-50 rounded-xl p-3 text-center ${view === "waiting" ? "ring-2 ring-yellow-500" : ""}`}>
            <p className="text-xs text-yellow-600 font-medium">Waiting for payment</p>
            <p className="text-sm font-bold text-yellow-800">{waiting.length}</p>
          </button>
          <button type="button" onClick={() => setView("all")} className={`bg-blue-50 rounded-xl p-3 text-center ${view === "all" ? "ring-2 ring-blue-500" : ""}`}>
            <p className="text-xs text-blue-600 font-medium">All orders</p>
            <p className="text-sm font-bold text-blue-800">{purchases.length}</p>
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center text-sm">
          <Link href="/marketplace" className="bg-white rounded-xl shadow p-3 text-green-700 font-medium">🛒 Marketplace</Link>
          <Link href="/market-prices" className="bg-white rounded-xl shadow p-3 text-green-700 font-medium">📈 Prices</Link>
          <Link href="/buyer/my-receipts" className="bg-white rounded-xl shadow p-3 text-green-700 font-medium">🧾 Receipts</Link>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="font-bold text-gray-800">📋 My Orders & Receipts</h3>
            <p className="text-xs text-gray-500">Showing {view === "paid" ? paid.length : view === "waiting" ? waiting.length : purchases.length} {view === "paid" ? "paid" : view === "waiting" ? "waiting" : ""} order{(view === "paid" ? paid.length : view === "waiting" ? waiting.length : purchases.length) !== 1 ? "s" : ""}</p>
          </div>

          {purchases.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">
              No orders yet. <Link href="/marketplace" className="text-green-700 underline">Browse the marketplace</Link>
            </div>
          ) : (
            <div className="divide-y">
              {(view === "paid" ? paid : view === "waiting" ? waiting : purchases).map((p: any) => {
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

                    {isWaiting && p.order_group && isFirstOfGroup(p) && (
                      <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-gray-700 space-y-1">
                        <p className="font-semibold text-gray-800">How to pay for this order</p>
                        {p.pay_currency && n(groupPay(p.order_group)) > 0 && (
                          <p>Amount: <b>{money(p.pay_currency, groupPay(p.order_group))}</b></p>
                        )}
                        <p>Method: <b>{p.payment_method_label || p.payment_method || "AgriVault will tell you"}</b></p>
                        {p.payment_account_name && <p>Name: {p.payment_account_name}</p>}
                        {p.payment_account_number && <p className="text-base font-bold text-gray-900">{p.payment_account_number}</p>}
                        {p.payment_instructions && <p className="whitespace-pre-line">{p.payment_instructions}</p>}
                        {p.payment_reference ? (
                          <p className="text-green-700">Your reference: {p.payment_reference}. Waiting for AgriVault to confirm.</p>
                        ) : (
                          <div className="flex gap-2 pt-1">
                            <input
                              value={refs && refs[p.order_group] ? refs[p.order_group] : ""}
                              onChange={(e) => setRefs({ ...(refs || {}), [p.order_group]: e.target.value })}
                              placeholder="Payment reference after you pay"
                              className="flex-1 px-2 py-1.5 border rounded-lg text-xs"
                            />
                            <button onClick={() => sendRef(p.order_group)} className="bg-green-600 text-white px-3 rounded-lg text-xs">Send</button>
                          </div>
                        )}
                        {refMsg && refMsg.group === p.order_group && (
                          <p className={refMsg.ok ? "text-green-700" : "text-red-600"}>{refMsg.text}</p>
                        )}
                        {whatsapp && (
                          <a
                            href={waLink(whatsapp, `Hello AgriVault, about my order ${groupReceipts(p.order_group)}.`)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block bg-green-500 text-white px-3 py-1.5 rounded-lg mt-1"
                          >
                            💬 Message us on WhatsApp
                          </a>
                        )}
                      </div>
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
