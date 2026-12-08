"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { boardUnit } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const emptyList: any[] = [];
const nothing: any = null;
const n = (v: any) => Number(v) || 0;

const SYMBOL: any = {
  SLE: "NLe", USD: "$", NGN: "₦", GHS: "GH₵", XOF: "CFA", GMD: "D", LRD: "L$", GNF: "FG", EUR: "€", GBP: "£",
};
const EMOJI: any = {
  rice: "🌾", cassava: "🥔", groundnut: "🥜", maize: "🌽", cocoa: "🍫", coffee: "☕",
  pepper: "🌶️", "palm oil": "🛢️", beans: "🫘", ginger: "🫚", "sweet potato": "🍠",
};
const TYPE_LABEL: any = { farmgate: "Farmgate (paid to farmers)", wholesale: "Wholesale", retail: "Retail" };
const TYPE_ORDER: any = { farmgate: 1, wholesale: 2, retail: 3 };

function money(code: string, value: number) {
  const digits = value < 10 ? 2 : value < 1000 ? 1 : 0;
  const text = value.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: value < 10 ? 2 : 0 });
  return `${SYMBOL[code] || code} ${text}`;
}

export default function MarketPricesPage() {
  const [board, setBoard] = useState(emptyList);
  const [fx, setFx] = useState(nothing);
  const [fxError, setFxError] = useState(false);
  const [boardError, setBoardError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("SLE");
  const [amount, setAmount] = useState("100");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/fx/board`, { cache: "no-store" });
        if (!res.ok) throw new Error("bad");
        const data = await res.json();
        if (alive) setBoard(Array.isArray(data) ? data : []);
      } catch {
        if (alive) setBoardError(true);
      }
      try {
        const res = await fetch(`${API_URL}/fx/rates`, { cache: "no-store" });
        if (!res.ok) throw new Error("bad");
        const data = await res.json();
        if (alive) setFx(data);
      } catch {
        if (alive) setFxError(true);
      }
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const leone = fx && fx.sle_per_usd ? n(fx.sle_per_usd) : 0;
  const canConvert = !!(fx && leone);
  const currencies: any[] = canConvert ? fx.currencies : [{ code: "SLE", name: "New Leone" }];

  // NLe -> any currency
  const convert = (nleValue: number, to: string) => {
    if (to === "SLE") return nleValue;
    if (!canConvert || !fx.rates[to]) return 0;
    return (nleValue / leone) * n(fx.rates[to]);
  };

  // Group the board by crop
  const crops: any = {};
  board.forEach((row: any) => {
    const key = String(row.crop_type || "").toLowerCase();
    if (!key) return;
    if (!crops[key]) crops[key] = { name: row.crop_type, variety: row.variety, rows: [] };
    crops[key].rows.push(row);
  });
  const cropList = Object.keys(crops).sort().map((k) => crops[k]);

  const others = ["USD", "NGN", "GHS"].filter((c) => c !== code);
  const amountNle = n(amount);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-green-700 text-white">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <Link href="/" className="font-bold">🌾 AgriVault</Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/">Home</Link>
            <Link href="/marketplace">Marketplace</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800">📈 Crop Prices in Sierra Leone</h1>
        <p className="text-gray-500 mb-5">Wholesale prices per bag (or per batta for palm oil), shown in leones and in dollars, naira, cedis and more.</p>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        ) : (
          <>
            {fxError && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 mb-4 text-sm">
                Exchange rates are not available right now, so prices are shown in leones only.
              </div>
            )}
            {fx && !leone && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 mb-4 text-sm">
                The leone rate is not in the rate feed yet, so other currencies are hidden for now.
              </div>
            )}

            <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
              {currencies.map((c: any) => (
                <button
                  key={c.code}
                  onClick={() => setCode(c.code)}
                  title={c.country || ""}
                  className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${code === c.code ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}
                >
                  {SYMBOL[c.code] || c.code} {c.code === "SLE" ? "NLe" : c.code}
                </button>
              ))}
            </div>

            {boardError ? (
              <div className="bg-red-50 text-red-700 rounded-xl p-6 text-center text-sm">Could not load the prices. It may be waking up, please try again in a moment.</div>
            ) : cropList.length === 0 ? (
              <div className="bg-white rounded-xl shadow p-10 text-center text-gray-500">No prices have been published yet.</div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {cropList.map((crop: any) => (
                  <div key={crop.name} className="bg-white rounded-xl shadow p-4">
                    <p className="font-bold text-gray-800 text-lg">
                      {EMOJI[String(crop.name).toLowerCase()] || "🌱"} {crop.name}
                    </p>
                    <div className="mt-3 space-y-3">
                      {crop.rows
                        .slice()
                        .sort((a: any, b: any) => (TYPE_ORDER[a.price_type] || 9) - (TYPE_ORDER[b.price_type] || 9))
                        .map((r: any) => {
                          const unit = boardUnit(crop.name);
                          const price = n(r.price_per_kg) * unit.size;
                          const prev = n(r.previous_price) * unit.size;
                          const change = prev > 0 ? ((price - prev) / prev) * 100 : null;
                          return (
                            <div key={r.price_type} className="border-t pt-2 first:border-0 first:pt-0">
                              <p className="text-xs text-gray-500">{TYPE_LABEL[r.price_type] || r.price_type}</p>
                              <p className="text-xl font-bold text-green-700">
                                {money(code, convert(price, code))}
                                <span className="text-xs font-normal text-gray-400"> per {unit.label} ({unit.size} {unit.base})</span>
                              </p>
                              {change !== null && Math.abs(change) >= 0.05 && (
                                <p className={`text-xs ${change >= 0 ? "text-green-700" : "text-red-600"}`}>
                                  {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}% since the last update
                                </p>
                              )}
                              {canConvert && (
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {code !== "SLE" ? `${money("SLE", price)} · ` : ""}
                                  {others.map((o) => `${money(o, convert(price, o))}`).join(" · ")}
                                </p>
                              )}
                              <p className="text-[11px] text-gray-400">Updated {new Date(r.recorded_at).toLocaleDateString()}</p>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {canConvert && (
              <div className="bg-white rounded-xl shadow p-4 mt-6">
                <p className="font-bold text-gray-800">Quick converter</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-sm text-gray-600">NLe</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-32 px-3 py-2 border rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-sm">
                  {["USD", "NGN", "GHS", "XOF"].filter((c) => fx.rates[c]).map((c) => (
                    <div key={c} className="bg-green-50 rounded-lg p-3">
                      <p className="text-xs text-green-700">{c}</p>
                      <p className="font-bold text-green-900">{money(c, convert(amountNle, c))}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="text-xs text-gray-400 mt-6">
              Exchange rates are indicative daily rates{fx && fx.date ? ` (${fx.date})` : ""}{fx && fx.stale ? ", last known" : ""}
              {fx && fx.leone_source === "pinned" ? ", leone rate set by AgriVault" : ""}. They are not the rate a bank or mobile money
              provider will give you. Crop prices are set by AgriVault and change with the market.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
