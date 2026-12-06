"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { nle } from "@/lib/currency";
import { baseUnit, gradeLabel, gradeNote, plural, sizeText, unitLabel } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const TOKEN_KEY = "agri_buyer_receipts_token";
const NAME_KEY = "agri_buyer_receipts_name";

const n = (v: any) => Number(v) || 0;
const emptyList: any[] = [];
const nothing: any = null;

const EMOJI: any = {
  rice: "🌾", cassava: "🥔", groundnut: "🥜", maize: "🌽", cocoa: "🍫", coffee: "☕",
  pepper: "🌶️", "palm oil": "🛢️", beans: "🫘", ginger: "🫚", "sweet potato": "🍠",
};
const emojiFor = (crop: string) => EMOJI[String(crop || "").toLowerCase()] || "🌱";

function readBuyer() {
  try {
    return JSON.parse(localStorage.getItem("agri_buyer") || "null");
  } catch {
    return null;
  }
}
const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
};

// Words for a lot: "20 big bags", "50 kg per bag", "NLe 840 per big bag"
const labelOf = (lot: any) => unitLabel(lot.crop_type, lot.sell_unit, n(lot.unit_size));
const countText = (lot: any, count: number) => `${count.toLocaleString()} ${plural(labelOf(lot), count)}`;

function Photo({ lot, className }: { lot: any; className: string }) {
  const [broken, setBroken] = useState(false);
  if (!lot.has_photo || broken) {
    return (
      <div className={`${className} bg-green-50 flex items-center justify-center text-5xl`}>
        {emojiFor(lot.crop_type)}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${API_URL}/marketplace/photo/${lot.id}`}
      alt={lot.crop_type || "Crop"}
      loading="lazy"
      onError={() => setBroken(true)}
      className={`${className} object-cover`}
    />
  );
}

export default function MarketplacePage() {
  const [lots, setLots] = useState(emptyList);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [crop, setCrop] = useState("");
  const [sort, setSort] = useState("newest");
  const [buyer, setBuyer] = useState(nothing);

  const [selected, setSelected] = useState(nothing);
  const [units, setUnits] = useState(1);
  const [needPassword, setNeedPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(nothing);

  // Guest request (no account)
  const [guestOpen, setGuestOpen] = useState(false);
  const [gName, setGName] = useState("");
  const [gPhone, setGPhone] = useState("");
  const [gNote, setGNote] = useState("");
  const [gTrap, setGTrap] = useState(""); // hidden field, only bots fill it
  const [guestDone, setGuestDone] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/marketplace/listings`, { cache: "no-store" });
      if (!res.ok) throw new Error("bad");
      const data = await res.json();
      setLots(Array.isArray(data) ? data : []);
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    setBuyer(readBuyer());
    load();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60000);
    return () => clearInterval(t);
  }, [load]);

  const crops = useMemo(() => {
    const seen: any[] = [];
    lots.forEach((l: any) => {
      if (l.crop_type && seen.indexOf(l.crop_type) === -1) seen.push(l.crop_type);
    });
    return seen.sort();
  }, [lots]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = lots.filter(
      (l: any) =>
        (!crop || l.crop_type === crop) &&
        (!q || `${l.crop_type || ""} ${l.variety || ""} ${l.warehouse_location || ""}`.toLowerCase().includes(q))
    );
    const by: any = {
      price_asc: (a: any, b: any) => n(a.price_per_base) - n(b.price_per_base),
      price_desc: (a: any, b: any) => n(b.price_per_base) - n(a.price_per_base),
      weight_desc: (a: any, b: any) => n(b.net_weight_kg) - n(a.net_weight_kg),
      newest: (a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    };
    return [...list].sort(by[sort] || by.newest);
  }, [lots, search, crop, sort]);

  const minFor = (lot: any) => Math.min(Math.max(1, n(lot.min_order_units)), n(lot.units_available));

  const openLot = (lot: any) => {
    setSelected(lot);
    setUnits(minFor(lot));
    setMsg("");
    setNeedPassword(false);
    setPassword("");
    setGuestOpen(false);
    setGuestDone(false);
  };

  const clampUnits = (lot: any, v: number) => Math.max(minFor(lot), Math.min(n(lot.units_available), Math.floor(v) || minFor(lot)));

  const submitOrder = async (lot: any, token: string, count: number) => {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`${API_URL}/marketplace/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ stockId: lot.id, units: count }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        try {
          localStorage.removeItem(TOKEN_KEY);
        } catch {}
        setNeedPassword(true);
        setMsg("Please confirm your password to continue.");
      } else if (!res.ok) {
        setMsg(data?.message || "Could not place the order.");
        load();
      } else {
        setDone(data);
        setSelected(null);
        load();
      }
    } catch {
      setMsg("Network error. Please try again.");
    }
    setBusy(false);
  };

  const startOrder = (lot: any) => {
    if (!buyer) {
      window.location.href = "/buyer/login";
      return;
    }
    const token = getToken();
    if (token) submitOrder(lot, token, units);
    else {
      setNeedPassword(true);
      setMsg("");
    }
  };

  const confirmPassword = async (e: any) => {
    e.preventDefault();
    if (!selected || !password) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`${API_URL}/review/buyer/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: buyer?.email || buyer?.phone || "", password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.token) {
        setMsg(data?.message || "Wrong password.");
        setBusy(false);
        return;
      }
      try {
        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(NAME_KEY, data.buyer?.companyName || data.buyer?.contactPerson || "");
      } catch {}
      setPassword("");
      setNeedPassword(false);
      await submitOrder(selected, data.token, units);
    } catch {
      setMsg("Network error. Please try again.");
      setBusy(false);
    }
  };

  const sendGuest = async (e: any) => {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`${API_URL}/marketplace/guest-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: gName, phone: gPhone, message: gNote, stockId: selected.id, units, website: gTrap }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(data?.message || "Could not send your request.");
      else setGuestDone(true);
    } catch {
      setMsg("Network error. Please try again.");
    }
    setBusy(false);
  };

  // Compare with the board price, per kg, for bagged goods only
  const vsMarket = (lot: any) => {
    const m = n(lot.market_price);
    if (!m || lot.sell_unit === "batta") return null;
    const pct = ((n(lot.price_per_base) - m) / m) * 100;
    return { pct, m };
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-green-700 text-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">🌾</span>
            <span className="font-bold leading-tight">AgriVault<br />Marketplace</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/">Home</Link>
            {buyer ? (
              <Link href="/buyer/dashboard" className="bg-white text-green-700 px-3 py-1.5 rounded-lg font-semibold">My account</Link>
            ) : (
              <>
                <Link href="/buyer/login">Buyer Login</Link>
                <Link href="/buyer/register" className="bg-white text-green-700 px-3 py-1.5 rounded-lg font-semibold">Register</Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800">🏬 Available Crops for Sale</h1>
        <p className="text-gray-500 mb-5">Verified, graded, warehouse-stored produce from Sierra Leone farmers. Sold by the bag, with the weight printed on each bag.</p>

        {done && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-5 text-sm text-green-900">
            <p className="font-bold">✅ Order placed. It is reserved for you.</p>
            <p className="mt-1">
              Receipt {done.receiptNumber} · {done.units} {plural(done.unitLabel, done.units)} of {done.crop} ({done.unitSize} {done.baseUnit} each) · total {nle(done.total)}.
              AgriVault will contact you to arrange payment and pickup. If it is not confirmed within 48 hours it is released.
            </p>
            <div className="mt-2 flex gap-4">
              <Link href="/buyer/dashboard" className="underline font-semibold">View in my account</Link>
              <button onClick={() => setDone(null)} className="underline">Dismiss</button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow p-3 mb-4 flex gap-2 flex-wrap">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search crop, variety, place..." className="px-3 py-2 border rounded-lg text-sm flex-1 min-w-[180px]" />
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="weight_desc">Biggest lots</option>
          </select>
        </div>

        {crops.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
            <button onClick={() => setCrop("")} className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${crop === "" ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>All</button>
            {crops.map((c: any) => (
              <button key={c} onClick={() => setCrop(c)} className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${crop === c ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>
                {emojiFor(c)} {c}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        ) : failed ? (
          <div className="bg-red-50 text-red-700 rounded-xl p-6 text-center text-sm">
            Could not load the marketplace. It may be waking up. <button onClick={load} className="underline">Try again</button>
          </div>
        ) : shown.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-10 text-center">
            <p className="text-gray-700 font-medium">{lots.length === 0 ? "No crops are listed right now." : "No crops match your search."}</p>
            <p className="text-gray-500 text-sm mt-1">Looking for a specific crop or quantity? Tell us and we will find it for you.</p>
            <Link href="/inquiry" className="inline-block mt-4 bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-semibold">Send an inquiry</Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {shown.map((lot: any) => {
              const cmp = vsMarket(lot);
              const perBase = n(lot.price_per_base);
              return (
                <div key={lot.id} className="bg-white rounded-xl shadow overflow-hidden flex flex-col">
                  <button onClick={() => openLot(lot)} className="text-left">
                    <Photo lot={lot} className="w-full h-44" />
                  </button>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-bold text-gray-800">{lot.crop_type} {lot.variety || ""}</h3>
                      {lot.grade && <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full whitespace-nowrap">{gradeLabel(lot.grade)}</span>}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      📍 {lot.warehouse_name || "AgriVault warehouse"}{lot.warehouse_location ? `, ${lot.warehouse_location}` : ""}
                    </p>
                    <p className="mt-3 text-sm font-semibold text-gray-800">{countText(lot, n(lot.units_available))} available</p>
                    <p className="text-xs text-gray-500">{sizeText(lot.sell_unit, n(lot.unit_size))} in each {labelOf(lot)}</p>
                    <p className="mt-2 text-xl font-bold text-green-700">
                      {nle(lot.list_price_per_unit)}
                      <span className="text-xs font-normal text-gray-400"> per {labelOf(lot)}</span>
                    </p>
                    <p className="text-xs text-gray-500">{nle(perBase)} per {baseUnit(lot.sell_unit)}</p>
                    {cmp && (
                      <p className={`text-xs mt-2 ${cmp.pct <= 0 ? "text-green-700" : "text-gray-500"}`}>
                        {cmp.pct <= 0 ? "▼" : "▲"} {Math.abs(cmp.pct).toFixed(1)}% {cmp.pct <= 0 ? "below" : "above"} market ({nle(cmp.m)}/kg)
                      </p>
                    )}
                    <div className="mt-4 flex gap-2">
                      <button onClick={() => openLot(lot)} className="flex-1 border border-green-600 text-green-700 py-2 rounded-lg text-sm font-semibold">Details</button>
                      <button onClick={() => openLot(lot)} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-semibold">Buy</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => !busy && setSelected(null)}>
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <Photo lot={selected} className="w-full h-56 sm:rounded-t-2xl" />
            <div className="p-5">
              <div className="flex justify-between items-start gap-2">
                <h2 className="text-xl font-bold text-gray-800">{selected.crop_type} {selected.variety || ""}</h2>
                <button onClick={() => setSelected(null)} className="text-gray-400 text-xl leading-none">✕</button>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Price per {labelOf(selected)}</p>
                  <p className="font-bold text-green-700">{nle(selected.list_price_per_unit)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">In each {labelOf(selected)}</p>
                  <p className="font-bold">{sizeText(selected.sell_unit, n(selected.unit_size))}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Available</p>
                  <p className="font-bold">{countText(selected, n(selected.units_available))}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Grade</p>
                  <p className="font-bold">{selected.grade ? gradeLabel(selected.grade) : "Not graded"}</p>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-2">{gradeNote(selected.crop_type)}</p>
              {selected.moisture_level && (
                <p className="text-xs text-gray-500 mt-1">
                  Moisture {selected.moisture_level}%
                  {String(selected.crop_type || "").toLowerCase().includes("cocoa") && n(selected.moisture_level) > 8 ? " (above the 8% limit for dry cocoa)" : ""}
                </p>
              )}
              <p className="text-sm text-gray-600 mt-3">📍 {selected.warehouse_name || "AgriVault warehouse"}{selected.warehouse_location ? `, ${selected.warehouse_location}` : ""}</p>
              {selected.description && <p className="text-sm text-gray-700 mt-3">{selected.description}</p>}

              {/* How many */}
              <div className="mt-5">
                <p className="text-sm font-medium text-gray-700 mb-2">
                  How many {plural(labelOf(selected), 2)}?
                  {minFor(selected) > 1 && <span className="text-xs text-gray-400"> (minimum {minFor(selected)})</span>}
                </p>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setUnits(clampUnits(selected, units - 1))} className="w-10 h-10 rounded-lg border text-xl">−</button>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={units}
                    min={minFor(selected)}
                    max={n(selected.units_available)}
                    onChange={(e) => setUnits(clampUnits(selected, Number(e.target.value)))}
                    className="w-20 text-center px-2 py-2 border rounded-lg text-lg font-semibold"
                  />
                  <button type="button" onClick={() => setUnits(clampUnits(selected, units + 1))} className="w-10 h-10 rounded-lg border text-xl">+</button>
                  <button type="button" onClick={() => setUnits(n(selected.units_available))} className="text-xs text-green-700 underline">All {n(selected.units_available)}</button>
                </div>
                <div className="bg-green-50 rounded-lg p-3 mt-3 text-sm">
                  <div className="flex justify-between">
                    <span>{countText(selected, units)} × {sizeText(selected.sell_unit, n(selected.unit_size))}</span>
                    <span className="font-medium">{(units * n(selected.unit_size)).toLocaleString()} {baseUnit(selected.sell_unit)}</span>
                  </div>
                  <div className="flex justify-between mt-1">
                    <span>Total</span>
                    <span className="font-bold text-green-800">{nle(units * n(selected.list_price_per_unit))}</span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-1">Payment is arranged with AgriVault after you order. Any fee is shown on your receipt.</p>
              </div>

              {msg && <p className="text-sm text-red-600 mt-3">{msg}</p>}

              {guestDone ? (
                <div className="mt-4 bg-green-50 rounded-xl p-4 text-sm text-green-900">
                  ✅ Thank you. We have your request and will call you on {gPhone}.
                </div>
              ) : needPassword ? (
                <form onSubmit={confirmPassword} className="mt-4 space-y-2">
                  <p className="text-sm text-gray-600">Confirm your password to place this order{buyer?.companyName ? ` as ${buyer.companyName}` : ""}.</p>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="Password" autoFocus />
                  <button disabled={busy || !password} className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold disabled:opacity-50">
                    {busy ? "Placing order..." : "Confirm and place order"}
                  </button>
                </form>
              ) : guestOpen ? (
                <form onSubmit={sendGuest} className="mt-4 space-y-2">
                  <p className="text-sm text-gray-600">Leave your details and AgriVault will call you to arrange this order. No account needed.</p>
                  <input value={gName} onChange={(e) => setGName(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="Your name" required />
                  <input value={gPhone} onChange={(e) => setGPhone(e.target.value)} inputMode="tel" className="w-full px-3 py-2 border rounded-lg" placeholder="Phone number" required />
                  <input value={gNote} onChange={(e) => setGNote(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="Note (optional), e.g. when you need it" />
                  <input value={gTrap} onChange={(e) => setGTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                  <button disabled={busy} className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold disabled:opacity-50">
                    {busy ? "Sending..." : "Send my request"}
                  </button>
                  <button type="button" onClick={() => setGuestOpen(false)} className="w-full text-sm text-gray-500 underline">Back</button>
                </form>
              ) : (
                <div className="mt-4 space-y-2">
                  <button onClick={() => startOrder(selected)} disabled={busy} className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold disabled:opacity-50">
                    {busy ? "Placing order..." : buyer ? `Order ${countText(selected, units)}` : "Log in to order"}
                  </button>
                  {!buyer && (
                    <button onClick={() => { setGuestOpen(true); setMsg(""); }} className="w-full border border-green-600 text-green-700 py-3 rounded-xl font-semibold">
                      No account? Request a call back
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
