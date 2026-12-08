"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ReceiptQR from "@/app/_components/ReceiptQR";
import { nle } from "@/lib/currency";
import { plural } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const nothing: any = null;
const n = (v: any) => Number(v) || 0;
const fmtNum = (v: any) => (v == null || v === "" ? "-" : Number(v).toLocaleString());
const fmtDate = (d: any) => (d ? new Date(d).toLocaleString() : "-");
const fmtDay = (d: any) => (d ? new Date(d).toLocaleDateString() : "-");

function Row(props: any) {
  return (
    <div className="flex justify-between gap-4 py-2 border-b last:border-0 text-sm">
      <span className="text-gray-500">{props.label}</span>
      <span className="font-medium text-gray-800 text-right">{props.value ?? "-"}</span>
    </div>
  );
}

function quantityText(d: any) {
  if (d.units && d.unit_size) {
    const unit = d.unit_label === "batta" ? "L" : "kg";
    return `${n(d.units).toLocaleString()} ${plural(d.unit_label || "bag", n(d.units))} × ${n(d.unit_size)} ${unit}`;
  }
  return `${fmtNum(d.quantity_kg)} kg`;
}

export default function VerifyReceipt() {
  const params: any = useParams();
  const code = String(params?.code || "").toUpperCase();
  const [state, setState] = useState("loading");
  const [data, setData] = useState(nothing);
  const [checkedAt, setCheckedAt] = useState("");

  useEffect(() => {
    if (!code) return;
    (async () => {
      try {
        // Marketplace orders first
        const res = await fetch(`${API_URL}/marketplace/receipt/${encodeURIComponent(code)}`, { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          setData({ ...d, kind: "marketplace" });
          setState("valid");
        } else if (res.status === 404) {
          // Farmer intake receipts and older purchases
          const old = await fetch(`${API_URL}/review/public/${encodeURIComponent(code)}`, { cache: "no-store" });
          if (old.status === 404) setState("invalid");
          else if (!old.ok) setState("error");
          else {
            const d = await old.json();
            setData({ ...d, kind: "legacy" });
            setState("valid");
          }
        } else {
          setState("error");
        }
      } catch {
        setState("error");
      }
      setCheckedAt(new Date().toLocaleString());
    })();
  }, [code]);

  const isMarket = data && data.kind === "marketplace";
  const status = String((data && data.status) || "").toLowerCase();
  const paid = status === "completed";
  const waiting = status === "pending";

  let bannerCls = "bg-green-600";
  let bannerIcon = "✅";
  let bannerText = "Verified AgriVault receipt";
  if (isMarket) {
    if (paid) {
      bannerText = "Verified purchase receipt";
    } else if (waiting) {
      bannerCls = "bg-yellow-500";
      bannerIcon = "⏳";
      bannerText = "Order placed, payment not confirmed yet";
    } else {
      bannerCls = "bg-gray-500";
      bannerIcon = "⛔";
      bannerText = "This order was cancelled";
    }
  } else if (data && data.type === "purchase") {
    bannerText = "Verified purchase receipt";
  }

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
            <div className={`${bannerCls} text-white p-5 text-center`}>
              <div className="text-4xl">{bannerIcon}</div>
              <p className="font-bold text-lg">{bannerText}</p>
              {data.receipt_number && <p className="font-mono text-xs mt-1 text-white/80">{data.receipt_number}</p>}
            </div>

            <div className="p-5">
              {isMarket ? (
                <>
                  <Row label="Buyer" value={data.company_name || data.contact_person} />
                  <Row label="Crop" value={`${data.crop_type ?? "-"}${data.variety ? ` (${data.variety})` : ""}`} />
                  <Row label="Quantity" value={quantityText(data)} />
                  {data.units && data.price_per_unit ? (
                    <Row label={`Price per ${data.unit_label || "bag"}`} value={nle(data.price_per_unit)} />
                  ) : null}
                  {!(data.units && data.price_per_unit) && <Row label="Price" value={nle(data.price_per_kg)} />}
                  <Row label="Subtotal" value={nle(data.subtotal)} />
                  {n(data.commission_amount) > 0 && <Row label={`Fee (${data.commission_percent}%)`} value={nle(data.commission_amount)} />}
                  <Row label="Total" value={nle(data.total_paid)} />
                  <Row label="Payment status" value={paid ? "Paid" : waiting ? "Waiting for payment" : "Cancelled"} />
                  {data.paid_at && <Row label="Paid on" value={fmtDate(data.paid_at)} />}
                  <Row label="Ordered on" value={fmtDate(data.created_at)} />

                  <div className="mt-4 bg-green-50 rounded-xl p-4">
                    <p className="text-xs font-bold text-green-800 uppercase tracking-wide mb-1">Where it came from</p>
                    <Row label="Warehouse" value={data.warehouse_name ? `${data.warehouse_name}${data.warehouse_location ? `, ${data.warehouse_location}` : ""}` : "-"} />
                    {data.origin && data.origin.district && <Row label="District" value={data.origin.district} />}
                    {data.origin && data.origin.intakeDate && <Row label="Received at warehouse" value={fmtDay(data.origin.intakeDate)} />}
                    <Row label="Grade" value={(data.origin && data.origin.grade) || "-"} />
                    {data.origin && data.origin.moisture ? <Row label="Moisture" value={`${data.origin.moisture}%`} /> : null}
                  </div>
                </>
              ) : data.type === "intake" ? (
                <>
                  <Row label="Farmer" value={data.farmer_name} />
                  <Row label="Farmer phone" value={data.farmer_phone} />
                  <Row label="Crop" value={`${data.crop_type ?? "-"}${data.variety ? ` (${data.variety})` : ""}`} />
                  {n(data.units) > 0 ? (
                    <>
                      <Row label="Quantity" value={`${n(data.units)} ${data.unit_label || "bag"}${n(data.units) === 1 ? "" : "s"} × ${n(data.unit_size)} ${/batta/i.test(String(data.unit_label || "")) ? "L" : "kg"}`} />
                      <Row label="Total volume" value={`${fmtNum(data.net_weight_kg)} ${/batta/i.test(String(data.unit_label || "")) ? "L" : "kg"}`} />
                      <Row label={`Price per ${data.unit_label || "bag"}`} value={nle(data.price_per_unit)} />
                    </>
                  ) : (
                    <>
                      <Row label="Net weight" value={`${fmtNum(data.net_weight_kg)} kg`} />
                      <Row label="Price per kg" value={nle(data.price_per_kg)} />
                    </>
                  )}
                  <Row label="Total value" value={nle(data.total_value)} />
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
                  <Row label="Price per kg" value={nle(data.price_per_kg)} />
                  <Row label="Subtotal" value={nle(data.subtotal)} />
                  <Row label="Total paid" value={nle(data.total_paid)} />
                  <Row label="Payment status" value={data.status} />
                  {data.paid_at && <Row label="Paid on" value={fmtDate(data.paid_at)} />}
                  <Row label="Date" value={fmtDate(data.created_at)} />
                </>
              )}

              <div className="flex justify-center mt-5">
                <ReceiptQR code={data.verify_code || code} size={140} />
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
