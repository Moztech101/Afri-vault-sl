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


// ---- Price analysis: breakdown, margin, change and a two-line chart (all per bag / batta) ----
function dayKey(d: any) { return String(d || "").slice(0, 10); }

function seriesOf(rows: any, size: number) {
  const byDay: any = {};
  (Array.isArray(rows) ? rows : []).forEach((r: any) => {
    const k = dayKey(r.date);
    if (!k) return;
    if (!byDay[k]) byDay[k] = [];
    byDay[k].push(n(r.avg_price) * size);
  });
  return Object.keys(byDay).sort().map((k: string) => ({
    date: k,
    value: byDay[k].reduce((a: number, b: number) => a + b, 0) / byDay[k].length,
  }));
}

function TwoLineChart(props: any) {
  const farm = props.farm;
  const whole = props.whole;
  const days = Array.from(new Set(farm.concat(whole).map((p: any) => p.date))).sort();
  if (days.length === 0) return <p className="text-gray-400 text-sm py-10 text-center">No price history for this crop yet.</p>;
  const all = farm.concat(whole).map((p: any) => p.value);
  const min = Math.min(...all);
  const max = Math.max(...all);
  const range = max - min || 1;
  const W = 640;
  const H = 220;
  const PAD = 34;
  const x = (d: any) => {
    const i = days.indexOf(d);
    return days.length === 1 ? W / 2 : PAD + (i * (W - 2 * PAD)) / (days.length - 1);
  };
  const y = (v: number) => H - PAD - ((v - min) / range) * (H - 2 * PAD);
  const line = (pts: any) => pts.map((p: any, i: number) => `${i === 0 ? "M" : "L"}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const draw = (pts: any, color: string) => (
    <g>
      <path d={line(pts)} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p: any) => (
        <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={4} fill={color}>
          <title>{`${p.date}: NLe ${Math.round(p.value).toLocaleString()}`}</title>
        </circle>
      ))}
    </g>
  );
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56">
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="#e5e7eb" />
        <text x={PAD} y={14} fontSize="11" fill="#6b7280">High NLe {Math.round(max).toLocaleString()}</text>
        <text x={PAD} y={H - PAD - 8} fontSize="11" fill="#6b7280">Low NLe {Math.round(min).toLocaleString()}</text>
        {draw(farm, "#16a34a")}
        {draw(whole, "#2563eb")}
        <text x={PAD} y={H - 8} fontSize="11" fill="#6b7280">{String(days[0]).slice(5)}</text>
        <text x={W - PAD} y={H - 8} fontSize="11" fill="#6b7280" textAnchor="end">{String(days[days.length - 1]).slice(5)}</text>
      </svg>
      <div className="flex gap-4 text-xs text-gray-600 mt-1">
        <span><span className="inline-block w-3 h-3 rounded-full bg-green-600 align-middle mr-1"></span>Farmgate (paid to farmers)</span>
        <span><span className="inline-block w-3 h-3 rounded-full bg-blue-600 align-middle mr-1"></span>Wholesale (paid by buyers)</span>
      </div>
    </div>
  );
}

const pctText = (a: number, b: number) => {
  if (!(b > 0)) return "-";
  const p = ((a - b) / b) * 100;
  return `${p >= 0 ? "+" : ""}${p.toFixed(1)}%`;
};

export default function MarketPricesPage() {
  const [board, setBoard] = useState(emptyList);
  const [fx, setFx] = useState(nothing);
  const [fxError, setFxError] = useState(false);
  const [boardError, setBoardError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("SLE");
  const [amount, setAmount] = useState("100");
  const [selCrop, setSelCrop] = useState("");
  const [trends, setTrends] = useState(nothing);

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

  // Load the price history of the chosen crop (defaults to the first crop on the board)
  useEffect(() => {
    const names = board.map((r: any) => r.crop_type).filter((c: any) => c);
    const pick = selCrop || names[0] || "";
    if (!pick) return;
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/price-history/trends?crop=${encodeURIComponent(pick)}`, { cache: "no-store" });
        const data = res.ok ? await res.json() : null;
        if (alive) setTrends(data);
      } catch {
        if (alive) setTrends(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [board, selCrop]);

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

            {cropList.length > 0 && (() => {
              const active = selCrop && crops[selCrop.toLowerCase()] ? crops[selCrop.toLowerCase()] : cropList[0];
              const u = boardUnit(active.name);
              const farm = seriesOf(trends && trends.farmgate, u.size).slice(-30);
              const whole = seriesOf(trends && trends.wholesale, u.size).slice(-30);
              const lastF = farm.length ? farm[farm.length - 1].value : 0;
              const lastW = whole.length ? whole[whole.length - 1].value : 0;
              const firstW = whole.length ? whole[0].value : 0;
              const hi = whole.length ? Math.max(...whole.map((p: any) => p.value)) : 0;
              const lo = whole.length ? Math.min(...whole.map((p: any) => p.value)) : 0;
              const tile = (label: string, value: string, note?: string) => (
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="font-bold text-gray-800">{value}</p>
                  {note ? <p className="text-[11px] text-gray-400">{note}</p> : null}
                </div>
              );
              const rowFor = (c: any) => {
                const un = boardUnit(c.name);
                const f = c.rows.find((r: any) => r.price_type === "farmgate");
                const w = c.rows.find((r: any) => r.price_type === "wholesale");
                return { c, un, f: f ? n(f.price_per_kg) * un.size : 0, w: w ? n(w.price_per_kg) * un.size : 0, wPrev: w ? n(w.previous_price) * un.size : 0 };
              };
              return (
                <div className="bg-white rounded-xl shadow p-4 mt-6">
                  <p className="font-bold text-gray-800">📊 Price analysis</p>
                  <p className="text-xs text-gray-500 mb-3">Prices per {u.label} ({u.size} {u.base}). Choose a crop to see how its price moved.</p>
                  <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
                    {cropList.map((c: any) => (
                      <button key={c.name} onClick={() => setSelCrop(c.name)}
                        className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${c.name === active.name ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>
                        {EMOJI[String(c.name).toLowerCase()] || "🌱"} {c.name}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    {tile("Wholesale now", lastW ? money(code, convert(lastW, code)) : "-", `per ${u.label}`)}
                    {tile("Farmgate now", lastF ? money(code, convert(lastF, code)) : "-", `per ${u.label}`)}
                    {tile("Gap (wholesale − farmgate)", lastW && lastF ? money(code, convert(lastW - lastF, code)) : "-", lastW && lastF ? `${pctText(lastW, lastF)} over farmgate` : "")}
                    {tile("Change in this period", pctText(lastW, firstW), firstW ? `High ${money(code, convert(hi, code))} · Low ${money(code, convert(lo, code))}` : "")}
                  </div>

                  <TwoLineChart farm={farm} whole={whole} />
                  {farm.length + whole.length <= 2 && (
                    <p className="text-xs text-gray-400 mt-2">The line appears once the price has been updated on more than one day.</p>
                  )}

                  <p className="font-semibold text-gray-700 mt-5 mb-2 text-sm">All crops at a glance</p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-left text-xs text-gray-500">
                        <tr><th className="py-2 pr-3">Crop</th><th className="pr-3">Unit</th><th className="pr-3">Farmgate</th><th className="pr-3">Wholesale</th><th className="pr-3">Gap</th><th>Last move</th></tr>
                      </thead>
                      <tbody>
                        {cropList.map(rowFor).map((x: any) => (
                          <tr key={x.c.name} className="border-t cursor-pointer hover:bg-gray-50" onClick={() => setSelCrop(x.c.name)}>
                            <td className="py-2 pr-3 font-medium">{x.c.name}</td>
                            <td className="pr-3 text-xs text-gray-500">{x.un.label}</td>
                            <td className="pr-3">{x.f ? money(code, convert(x.f, code)) : "-"}</td>
                            <td className="pr-3">{x.w ? money(code, convert(x.w, code)) : "-"}</td>
                            <td className="pr-3">{x.f && x.w ? pctText(x.w, x.f) : "-"}</td>
                            <td className={x.wPrev && x.w >= x.wPrev ? "text-green-700" : "text-red-600"}>{x.wPrev ? pctText(x.w, x.wPrev) : "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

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
