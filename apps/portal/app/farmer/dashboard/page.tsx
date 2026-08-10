"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function FarmerDashboard() {
  const router = useRouter();
  const [farmer, setFarmer] = useState<any>(null);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [storageFees, setStorageFees] = useState<any[]>([]);
  const [pendingFees, setPendingFees] = useState(0);
  const [stats, setStats] = useState({ totalValue: 0, totalPaid: 0, balance: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("agri_farmer");
    if (!stored) {
      router.push("/farmer/login");
      return;
    }

    const f = JSON.parse(stored);
    setFarmer(f);

    fetch(`${API_URL}/intake-receipts/farmer/${f.id}`)
      .then((r) => r.json())
      .then((data) => {
        const receiptList = Array.isArray(data) ? data : [];
        setReceipts(receiptList);
        const totalValue = receiptList.reduce((sum: number, r: any) => sum + (Number(r.gross_value || r.grossValue) || 0), 0);

        fetch(`${API_URL}/payments/farmer/${f.id}`)
          .then((r2) => r2.json())
          .then((paymentData) => {
            const paymentList = Array.isArray(paymentData) ? paymentData : [];
            setPayments(paymentList);
            const totalPaid = paymentList.reduce((sum: number, p: any) => sum + (Number(p.amount_paid || p.amountPaid) || 0), 0);

            fetch(`${API_URL}/storage-fees/farmer/${f.id}`)
              .then((r3) => r3.json())
              .then((feeData) => {
                const feeList = Array.isArray(feeData) ? feeData : [];
                setStorageFees(feeList);
                const pending = feeList
                  .filter((fee: any) => fee.status === 'pending')
                  .reduce((sum: number, fee: any) => sum + Number(fee.total_fee), 0);
                setPendingFees(pending);
                setStats({ totalValue, totalPaid, balance: totalValue - totalPaid });
                setLoading(false);
              })
              .catch(() => {
                setStats({ totalValue, totalPaid, balance: totalValue - totalPaid });
                setLoading(false);
              });
          })
          .catch(() => {
            setStats({ totalValue, totalPaid: 0, balance: totalValue });
            setLoading(false);
          });
      })
      .catch(() => setLoading(false));
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("agri_farmer");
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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-green-700 text-white p-4">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-lg font-bold">AgriVault</h1>
            <p className="text-green-200 text-xs">Farmer Portal</p>
          </div>
          <button onClick={handleLogout} className="text-sm bg-green-800 px-3 py-1 rounded-lg">Logout</button>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="text-lg font-bold text-gray-800">👋 Welcome, {farmer.firstName} {farmer.lastName}</h2>
          <p className="text-gray-500 text-sm">{farmer.phoneNumber}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-blue-50 rounded-xl p-3 text-center">
            <p className="text-xs text-blue-600 font-medium">Total Value</p>
            <p className="text-sm font-bold text-blue-800">Le {stats.totalValue.toLocaleString()}</p>
          </div>
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-xs text-green-600 font-medium">Paid</p>
            <p className="text-sm font-bold text-green-800">Le {stats.totalPaid.toLocaleString()}</p>
          </div>
          <div className="bg-orange-50 rounded-xl p-3 text-center">
            <p className="text-xs text-orange-600 font-medium">Balance</p>
            <p className="text-sm font-bold text-orange-800">Le {stats.balance.toLocaleString()}</p>
          </div>
          <div className="bg-red-50 rounded-xl p-3 text-center">
            <p className="text-xs text-red-600 font-medium">Storage Fees Due</p>
            <p className="text-sm font-bold text-red-800">Le {pendingFees.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="font-bold text-gray-800">📋 My Receipts</h3>
            <p className="text-xs text-gray-500">{receipts.length} warehouse receipt{receipts.length !== 1 ? 's' : ''}</p>
          </div>
          {receipts.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">No receipts yet</div>
          ) : (
            <div className="divide-y">
              {receipts.map((r) => (
                <div key={r.id} className="p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{r.crop_type || r.cropType} {r.variety || ''}</p>
                      <p className="text-xs text-gray-500">Receipt: {r.receipt_number || r.receiptNumber}</p>
                      <p className="text-xs text-gray-500">{new Date(r.created_at || r.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600 text-sm">Le {Number(r.gross_value || r.grossValue).toLocaleString()}</p>
                      <p className="text-xs text-gray-500">{Number(r.net_weight_kg || r.netWeightKg).toFixed(1)} kg</p>
                    </div>
                  </div>
                  {r.qr_code_url || r.qrCodeUrl ? (
                    <div className="mt-2">
                      <img src={r.qr_code_url || r.qrCodeUrl} alt="QR" className="w-16 h-16 mx-auto" />
                      <p className="text-center text-xs text-gray-400 mt-1">Scan to verify</p>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="font-bold text-gray-800">💰 My Payments</h3>
            <p className="text-xs text-gray-500">{payments.length} payment{payments.length !== 1 ? 's' : ''} received</p>
          </div>
          {payments.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">No payments recorded yet</div>
          ) : (
            <div className="divide-y">
              {payments.map((p) => (
                <div key={p.id} className="p-4 hover:bg-gray-50 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">Le {Number(p.amount_paid || p.amountPaid).toLocaleString()}</p>
                    <p className="text-xs text-gray-500">{p.payment_method || p.paymentMethod || 'Cash'}</p>
                    <p className="text-xs text-gray-400">{new Date(p.created_at || p.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium">Paid</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="font-bold text-gray-800">🏭 Storage Fees</h3>
            <p className="text-xs text-gray-500">{storageFees.length} fee record{storageFees.length !== 1 ? 's' : ''}</p>
          </div>
          {storageFees.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">No storage fees yet</div>
          ) : (
            <div className="divide-y">
              {storageFees.map((fee) => (
                <div key={fee.id} className="p-4 hover:bg-gray-50 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">Le {Number(fee.total_fee).toLocaleString()}</p>
                    <p className="text-xs text-gray-500">{Number(fee.net_weight_kg).toFixed(1)} kg × Le {Number(fee.rate_per_kg_per_month)}/kg × {fee.months_stored} mo</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${fee.status === 'pending' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}`}>
                    {fee.status === 'pending' ? 'Due' : 'Paid'}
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
