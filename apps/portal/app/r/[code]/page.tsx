"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ReceiptQR from "@/app/_components/ReceiptQR";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const fmtNum = (n: any) => (n == null || n === "" ? "-" : Number(n).toLocaleString());
const fmtDate = (d: any) => (d ? new Date(d).toLocaleString() : "-");

export default function VerifyReceipt() {
  const params = useParams<{ code: string }>();
  const code = String(params?.code || "").toUpperCase();
  const [state, setState] = useState<"loading" | "valid" | "invalid" | "error">("loading");
  const [data, setData] = useState<any>(null);
  const [checkedAt, setCheckedAt] = useState("");

  useEffect(() => {
    if (!code) return;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/review/public/${encodeURIComponent(code)}`);
        if (res.status === 404) setState("invalid");
        else if (!res.ok) setState("error");
        else {
          setData(await res.json());
          setState("valid");
        }
      } catch {
        setState("error");
      }
      setCheckedAt(new Date().toLocaleString());
    })();
  }, [code]);

  const Row = ({ label, value }: { label: string; value: any }) => (
    <div className="flex justify-between gap-4 py-2 border-b last:border-0 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800 text-right">{value ?? "-"}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-4">
          <p className="text-xl font-bold text-green-700">AgriVault-SL</p>
          <p className="text-xs text-gray-500">Receipt verification</p>
        </div>

        {state === "loading" && <p className="text-center text-gray-500 py-12">Checking receipt...</p>}

        {state === "invalid" && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
            <div className="text-5xl mb-2">❌</div>
            <p className="font-bold text-red-700 text-lg">Not a valid receipt</p>
            <p className="text-sm text-red-600 mt-2">
              No AgriVault receipt matches this code. If someone gave you this receipt as proof, do not accept it.
            </p>
          </div>
        )}

        {state === "error" && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6 text-center">
            <p className="font-bold text-yellow-800">Could not check right now</p>
            <p className="text-sm text-yellow-700 mt-2">Check your internet connection and scan again.</p>
          </div>
        )}

        {state === "valid" && data && (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="bg-green-600 text-white p-5 text-center">
              <div className="text-4xl">✅</div>
              <p className="font-bold text-lg">
                {data.type === "purchase" ? "Verified purchase receipt" : "Verified AgriVault receipt"}
              </p>
              {data.receipt_number && <p className="font-mono text-xs mt-1 text-green-100">{data.receipt_number}</p>}
            </div>

            <div className="p-5">
              {data.type === "intake" ? (
                <>
                  <Row label="Farmer" value={data.farmer_name} />
                  <Row label="Farmer phone" value={data.farmer_phone} />
                  <Row label="Crop" value={`${data.crop_type ?? "-"}${data.variety ? ` (${data.variety})` : ""}`} />
                  <Row label="Net weight" value={`${fmtNum(data.net_weight_kg)} kg`} />
                  <Row label="Price per kg" value={`Le ${fmtNum(data.price_per_kg)}`} />
                  <Row label="Total value" value={`Le ${fmtNum(data.total_value)}`} />
                  <Row label="Quality grade" value={data.quality_grade} />
                  <Row label="Moisture" value={data.moisture_level ? `${data.moisture_level}%` : "-"} />
                  <Row label="Warehouse" value={data.warehouse_name} />
                  <Row label="Date" value={fmtDate(data.created_at)} />
                </>
              ) : (
                <>
                  <Row label="Buyer" value={data.company_name || data.contact_person} />
                  <Row label="Crop" value={`${data.crop_type ?? "-"}${data.variety ? ` (${data.variety})` : ""}`} />
                  <Row label="Quantity" value={`${fmtNum(data.quantity_kg)} kg`} />
                  <Row label="Price per kg" value={`Le ${fmtNum(data.price_per_kg)}`} />
                  <Row label="Subtotal" value={`Le ${fmtNum(data.subtotal)}`} />
                  <Row label="Total paid" value={`Le ${fmtNum(data.total_paid)}`} />
                  <Row label="Payment status" value={data.status} />
                  {data.paid_at && <Row label="Paid on" value={fmtDate(data.paid_at)} />}
                  <Row label="Date" value={fmtDate(data.created_at)} />
                </>
              )}

              <div className="flex justify-center mt-5">
                <ReceiptQR code={data.verify_code} size={140} />
              </div>

              <p className="text-[11px] text-gray-400 text-center mt-4">
                Checked live against AgriVault records on {checkedAt}.
              </p>

              <button onClick={() => window.print()} className="w-full mt-4 bg-gray-800 text-white py-3 rounded-xl text-sm font-medium print:hidden">
                Print / Save as PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
