"use client";

import { nle } from "@/lib/currency";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

async function fetchList(url: string): Promise<any[]> {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

const money = (v: any) => nle(v);
const dateText = (v: any) => (v ? new Date(v).toLocaleDateString() : "-");

// Where is this produce now? (set by the API from the receipt and company stock)
const STAGE: any = {
  in_warehouse: { text: "Stored in warehouse", cls: "bg-gray-100 text-gray-600" },
  bought: { text: "Bought by AgriVault", cls: "bg-blue-100 text-blue-700" },
  listed: { text: "On the marketplace", cls: "bg-green-100 text-green-700" },
  sold: { text: "Sold", cls: "bg-purple-100 text-purple-700" },
};
const baseOf = (r: any) => (/batta/i.test(String((r && r.unit_label) || "")) ? "L" : "kg");
const bagLine = (r: any) =>
  r && Number(r.units) > 0
    ? `${Number(r.units)} ${r.unit_label || "bag"}${Number(r.units) === 1 ? "" : "s"} × ${Number(r.unit_size)} ${baseOf(r)}`
    : `${Number(r.net_weight_kg || 0).toFixed(1)} kg (old-style receipt)`;


export default function FarmerDashboard() {
  const router = useRouter();
  const [farmer, setFarmer] = useState<any>(null);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [storageFees, setStorageFees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("agri_farmer");
    if (!stored) {
      router.push("/farmer/login");
      return;
    }

    let f: any;
    try {
      f = JSON.parse(stored);
    } catch {
      localStorage.removeItem("agri_farmer");
      router.push("/farmer/login");
      return;
    }
    setFarmer(f);

    Promise.all([
      fetchList(`${API_URL}/intake-receipts/farmer/${f.id}`),
      fetchList(`${API_URL}/payments/farmer/${f.id}`),
      fetchList(`${API_URL}/storage-fees/farmer/${f.id}`),
    ]).then(([r, p, s]) => {
      setReceipts(r);
      setPayments(p);
      setStorageFees(s);
      setLoading(false);
    });
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("agri_farmer");
    try {
      localStorage.removeItem("agri_farmer_token");
    } catch {}
    router.push("/farmer/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (!farmer) return null;

  const farmerName = farmer.fullName || farmer.full_name || "Farmer";
  const farmerPhone = farmer.phone || farmer.phoneNumber;

  const totalValue = receipts.reduce((sum, r) => sum + (Number(r.total_value) || 0), 0);
  const totalPaid = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const balance = totalValue - totalPaid;
  const pendingFees = storageFees
    .filter((fee) => fee.status === "pending")
    .reduce((sum, fee) => sum + (Number(fee.total_fee) || 0), 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-green-700 text-white p-4">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-lg font-bold">AgriVault</h1>
            <p className="text-green-200 text-xs">Farmer Portal</p>
          </div>
          <button onClick={handleLogout} className="text-sm bg-green-800 px-3 py-1 rounded-lg">
            Logout
          </button>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="text-lg font-bold text-gray-800">👋 Welcome, {farmerName}</h2>
          <p className="text-gray-500 text-sm">{farmerPhone ? `+${String(farmerPhone).replace(/^\+/, "")}` : ""}</p>
          {farmer.location && <p className="text-gray-400 text-xs mt-1">📍 {farmer.location}</p>}
        </div>

        <Link
          href="/farmer/receipts"
          className="block bg-green-600 text-white rounded-xl shadow p-4 text-center font-bold hover:bg-green-700 transition"
        >
          📋 View receipts &amp; QR codes
          <span className="block text-xs font-normal text-green-100 mt-0.5">Show a QR code as proof of your produce</span>
        </Link>

        <Link
          href="/market-prices"
          className="block bg-white border border-green-600 text-green-700 rounded-xl shadow p-4 text-center font-bold hover:bg-green-50 transition"
        >
          📈 Market prices
          <span className="block text-xs font-normal text-gray-500 mt-0.5">See how crop prices move, per bag or batta</span>
        </Link>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-blue-50 rounded-xl p-3 text-center">
            <p className="text-xs text-blue-600 font-medium">Total Value</p>
            <p className="text-sm font-bold text-blue-800">{money(totalValue)}</p>
          </div>
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-xs text-green-600 font-medium">Paid</p>
            <p className="text-sm font-bold text-green-800">{money(totalPaid)}</p>
          </div>
          <div className="bg-orange-50 rounded-xl p-3 text-center">
            <p className="text-xs text-orange-600 font-medium">Balance</p>
            <p className="text-sm font-bold text-orange-800">{money(balance)}</p>
          </div>
          <div className="bg-red-50 rounded-xl p-3 text-center">
            <p className="text-xs text-red-600 font-medium">Storage Fees Due</p>
            <p className="text-sm font-bold text-red-800">{money(pendingFees)}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b flex justify-between items-center">
            <div>
              <h3 className="font-bold text-gray-800">📋 My Receipts</h3>
              <p className="text-xs text-gray-500">
                {receipts.length} warehouse receipt{receipts.length !== 1 ? "s" : ""}
              </p>
            </div>
            <Link href="/farmer/receipts" className="text-xs text-green-700 font-semibold underline">
              View all →
            </Link>
          </div>
          {receipts.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">No receipts yet</div>
          ) : (
            <div className="divide-y">
              {receipts.map((r) => (
                <Link key={r.id} href={`/farmer/receipts?open=${r.id}`} className="block p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">
                        {r.crop_type || "-"} {r.variety || ""}
                      </p>
                      <p className="text-xs text-gray-500">Receipt: {r.receipt_number || "-"}</p>
                      <p className="text-xs text-gray-500">{dateText(r.created_at)}</p>
                      {STAGE[r.stage] && (
                        <span className={`inline-block mt-1 text-[11px] px-2 py-0.5 rounded-full ${STAGE[r.stage].cls}`}>{STAGE[r.stage].text}</span>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600 text-sm">{money(r.total_value)}</p>
                      <p className="text-xs text-gray-500">{bagLine(r)}</p>
                      <p className="text-[11px] text-green-700 mt-1">View QR ›</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="font-bold text-gray-800">💰 My Payments</h3>
            <p className="text-xs text-gray-500">
              {payments.length} payment{payments.length !== 1 ? "s" : ""} received
            </p>
          </div>
          {payments.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">No payments recorded yet</div>
          ) : (
            <div className="divide-y">
              {payments.map((p) => (
                <div key={p.id} className="p-4 hover:bg-gray-50 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{money(p.amount)}</p>
                    <p className="text-xs text-gray-500">{p.payment_method || "Cash"}</p>
                    <p className="text-xs text-gray-400">{dateText(p.created_at)}</p>
                  </div>
                  <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium">
                    Paid
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="font-bold text-gray-800">🏭 Storage Fees</h3>
            <p className="text-xs text-gray-500">
              {storageFees.length} fee record{storageFees.length !== 1 ? "s" : ""}
            </p>
          </div>
          {storageFees.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">No storage fees yet</div>
          ) : (
            <div className="divide-y">
              {storageFees.map((fee) => (
                <div key={fee.id} className="p-4 hover:bg-gray-50 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{money(fee.total_fee)}</p>
                    <p className="text-xs text-gray-500">
                      Storing {Number(fee.net_weight_kg || 0).toFixed(1)} kg · NLe {Number(fee.fee_per_kg_per_month || 0) >= 10 ? 0.1 : Number(fee.fee_per_kg_per_month || 0)} per kg per month ·{" "}
                      {fee.months_stored ?? 0} month{Number(fee.months_stored) === 1 ? "" : "s"}
                    </p>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded-full font-medium ${
                      fee.status === "pending" ? "bg-orange-100 text-orange-700" : "bg-green-100 text-green-700"
                    }`}
                  >
                    {fee.status === "pending" ? "Due" : "Paid"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="text-center text-xs text-gray-400 pb-6">
          <p>AgriVault - Empowering Farmers</p>
          <p>Questions? Contact your warehouse manager</p>
        </div>
      </div>
    </div>
  );
}
