"use client";

import { nle } from "@/lib/currency";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function VerifyReceipt() {
  const params = useParams();
  const receiptNumber = params.receiptNumber as string;
  const [receipt, setReceipt] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/intake-receipts/verify/${receiptNumber}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.id) setReceipt(data);
        else setError("Receipt not found");
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to verify receipt");
        setLoading(false);
      });
  }, [receiptNumber]);

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;
  if (error) return <div className="p-12 text-center text-red-600">{error}</div>;
  if (!receipt) return <div className="p-12 text-center">Receipt not found</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-green-700 text-white p-6 text-center">
          <div className="text-5xl mb-2">✅</div>
          <h1 className="text-xl font-bold">Valid Receipt</h1>
          <p className="text-green-200 text-sm">Verified by AgriVault</p>
        </div>
        <div className="p-6 space-y-4">
          <div className="text-center">
            <p className="text-gray-500 text-sm">Receipt Number</p>
            <p className="text-lg font-mono font-bold text-gray-800">{receipt.receiptNumber}</p>
          </div>
          <div className="border-t pt-4 space-y-3">
            <div className="flex justify-between"><span className="text-gray-500">Crop</span><span className="font-semibold">{receipt.cropType} {receipt.variety || ''} (Grade {receipt.grade || 'N/A'})</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Net Weight</span><span className="font-semibold">{Number(receipt.netWeightKg).toFixed(2)} kg</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Gross Value</span><span className="font-semibold text-green-600">{nle(Number(receipt.grossValue))}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Balance</span><span className="font-semibold text-green-600">{nle(Number(receipt.balanceAmount))}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Date</span><span className="font-semibold">{new Date(receipt.createdAt).toLocaleDateString()}</span></div>
          </div>
          <div className="bg-green-50 rounded-xl p-4 text-center">
            <p className="text-xs text-green-700">This receipt is authentic and stored in the AgriVault system.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
