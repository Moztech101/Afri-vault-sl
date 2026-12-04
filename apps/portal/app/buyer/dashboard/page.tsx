"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ReceiptQR from "@/app/_components/ReceiptQR";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function BuyerDashboard() {
  const router = useRouter();
  const [buyer, setBuyer] = useState<any>(null);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [openQr, setOpenQr] = useState<string | null>(null);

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
    try {
      const res = await fetch(`${API_URL}/buyer-purchases/buyer/${buyerId}`);
      const data = await res.json();
      setPurchases(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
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

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  );

  if (!buyer) return null;

  const totalSpent = purchases.reduce((sum, p) => sum + (Number(p.total_paid) || 0), 0);
  const totalCommission = purchases.reduce((sum, p) => sum + (Number(p.commission_amount) || 0), 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-blue-700 text-white p-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-lg font-bold">AgriVault</h1>
            <p className="text-blue-200 text-xs">Buyer Portal</p>
          </div>
          <div className="flex gap-3">
            <Link href="/marketplace" className="text-sm bg-blue-600 px-3 py-1 rounded-lg">Browse</Link>
            <button onClick={handleLogout} className="text-sm bg-blue-800 px-3 py-1 rounded-lg">Logout</button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="text-lg font-bold text-gray-800">🏪 Welcome, {buyer.companyName}</h2>
          <p className="text-gray-500 text-sm">{buyer.contactPerson} • {buyer.phone}</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-blue-50 rounded-xl p-3 text-center">
            <p className="text-xs text-blue-600 font-medium">Total Spent</p>
            <p className="text-sm font-bold text-blue-800">Le {totalSpent.toLocaleString()}</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-3 text-center">
            <p className="text-xs text-purple-600 font-medium">Commission Paid</p>
            <p className="text-sm font-bold text-purple-800">Le {totalCommission.toLocaleString()}</p>
          </div>
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-xs text-green-600 font-medium">Transactions</p>
            <p className="text-sm font-bold text-green-800">{purchases.length}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="font-bold text-gray-800">📋 Purchase History & Receipts</h3>
            <p className="text-xs text-gray-500">{purchases.length} transaction{purchases.length !== 1 ? 's' : ''}</p>
          </div>

          {purchases.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">
              No purchases yet. <Link href="/marketplace" className="text-blue-600 underline">Browse marketplace</Link>
            </div>
          ) : (
            <div className="divide-y">
              {purchases.map((p) => (
                <div key={p.id} className="p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{p.crop_type} {p.variety || ''}</p>
                      <p className="text-xs text-gray-500">Receipt: {p.receipt_number}</p>
                      <p className="text-xs text-gray-500">{new Date(p.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-800 text-sm">Le {Number(p.total_paid).toLocaleString()}</p>
                      <p className="text-xs text-gray-500">{Number(p.quantity_kg).toFixed(1)} kg @ Le {Number(p.price_per_kg).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    <span>Subtotal: Le {Number(p.subtotal).toLocaleString()}</span>
                    <span>Commission ({p.commission_percent}%): Le {Number(p.commission_amount).toLocaleString()}</span>
                    <span className={`px-2 py-0.5 rounded-full ${p.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {p.status}
                    </span>
                  </div>

                  <div className="mt-3">
                    {p.verify_code ? (
                      <button
                        onClick={() => setOpenQr(openQr === p.id ? null : p.id)}
                        className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg"
                      >
                        {openQr === p.id ? "Hide QR code" : "Show QR code"}
                      </button>
                    ) : (
                      <Link href="/buyer/my-receipts" className="text-xs text-blue-700 underline">View receipt &amp; QR ›</Link>
                    )}
                  </div>

                  {openQr === p.id && p.verify_code && (
                    <div className="mt-3 flex flex-col items-center gap-2 bg-gray-50 rounded-xl p-4">
                      <ReceiptQR code={p.verify_code} size={170} />
                      <p className="text-[11px] text-gray-500 text-center">Show this QR code at the warehouse as proof of purchase. Anyone can scan it to check it is real.</p>
                      <a href={`/r/${p.verify_code}`} target="_blank" rel="noreferrer" className="text-xs bg-blue-600 text-white px-4 py-2 rounded-lg">
                        Printable receipt
                      </a>
                    </div>
                  )}
                </div>
              ))}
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
