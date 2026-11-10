"use client";

import { QRCodeSVG } from "qrcode.react";
import { formatCode, receiptUrl } from "@/lib/receipt";

export default function ReceiptQR({ code, size = 160 }: { code?: string | null; size?: number }) {
  if (!code) return null;
  return (
    <div className="inline-flex flex-col items-center bg-white p-3 rounded-xl border">
      <QRCodeSVG value={receiptUrl(code)} size={size} level="M" />
      <p className="mt-2 font-mono text-xs tracking-wider text-gray-700">{formatCode(code)}</p>
    </div>
  );
}
