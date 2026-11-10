"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function EnterCode() {
  const router = useRouter();
  const [code, setCode] = useState("");

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.replace(/[^a-z0-9]/gi, "").toUpperCase();
    if (clean.length >= 8) router.push(`/r/${clean}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <form onSubmit={go} className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-sm space-y-4">
        <div className="text-center">
          <p className="text-xl font-bold text-green-700">AgriVault-SL</p>
          <p className="text-sm text-gray-500">Check a receipt</p>
        </div>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Receipt code, e.g. A1B2-C3D4-E5F6"
          className="w-full px-4 py-3 border border-gray-200 rounded-xl font-mono text-center tracking-wider"
        />
        <button type="submit" className="w-full bg-green-600 text-white py-3 rounded-xl font-bold">Check receipt</button>
      </form>
    </div>
  );
}
