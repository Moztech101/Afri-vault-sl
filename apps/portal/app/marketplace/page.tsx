"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { nle } from "@/lib/currency";
import { baseUnit, gradeLabel, gradeNote, plural, sizeText, unitLabel, waLink } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const TOKEN_KEY = "agri_buyer_receipts_token";
const NAME_KEY = "agri_buyer_receipts_name";
const CART_KEY = "agri_cart";

const n = (v: any) => Number(v) || 0;
const emptyList: any[] = [];
const nothing: any = null;
const emptyConfig: any = { methods: [], contact: { whatsapp: "", phone: "", email: "" } };

const SYMBOL: any = {
  SLE: "NLe", USD: "$", NGN: "₦", GHS: "GH₵", XOF: "CFA", GMD: "D", LRD: "L$", GNF: "FG", EUR: "€", GBP: "£",
};
function fmtCur(code: string, value: number) {
  if (code === "SLE") return nle(value);
  const digits = value < 10 ? 2 : value < 1000 ? 1 : 0;
  const text = value.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: value < 10 ? 2 : 0 });
  return `${SYMBOL[code] || code} ${text}`;
}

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
  const [config, setConfig] = useState(emptyConfig);
  const [fx, setFx] = useState(nothing);

  // Lot details
  const [selected, setSelected] = useState(nothing);
  const [units, setUnits] = useState(1);
  const [guestOpen, setGuestOpen] = useState(false);
  const [gName, setGName] = useState("");
  const [gPhone, setGPhone] = useState("");
  const [gNote, setGNote] = useState("");
  const [gTrap, setGTrap] = useState(""); // hidden field, only bots fill it
  const [guestDone, setGuestDone] = useState(false);

  // Cart and checkout
  const [cart, setCart] = useState(emptyList);
  const [cartReady, setCartReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [step, setStep] = useState("cart");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [payCurrency, setPayCurrency] = useState("SLE");
  const [needPassword, setNeedPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  // After the order
  const [done, setDone] = useState(nothing);
  const [reference, setReference] = useState("");
  const [refSent, setRefSent] = useState(false);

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

  const loadConfig = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/marketplace/config`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setConfig({
          methods: Array.isArray(data.methods) ? data.methods : [],
          contact: data.contact || emptyConfig.contact,
        });
      }
    } catch {}
    try {
      const res = await fetch(`${API_URL}/fx/rates`, { cache: "no-store" });
      if (res.ok) setFx(await res.json());
    } catch {}
  }, []);

  useEffect(() => {
    setBuyer(readBuyer());
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      if (Array.isArray(saved)) setCart(saved);
    } catch {}
    setCartReady(true);
    load();
    loadConfig();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60000);
    return () => clearInterval(t);
  }, [load, loadConfig]);

  // Remember the cart on this phone
  useEffect(() => {
    if (!cartReady) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart, cartReady]);

  // Drop lots that were sold, and keep quantities within what is left
  useEffect(() => {
    if (loading || failed) return;
    const byId: any = {};
    lots.forEach((l: any) => {
      byId[l.id] = l;
    });
    const next: any[] = [];
    cart.forEach((c: any) => {
      const l = byId[c.id];
      if (!l) return;
      const max = n(l.units_available);
      if (max < 1) return;
      next.push({ id: c.id, units: Math.max(1, Math.min(max, n(c.units))) });
    });
    if (JSON.stringify(next) !== JSON.stringify(cart)) setCart(next);
  }, [lots, loading, failed, cart]);

  // Pick the first way to pay by default
  const methods: any[] = config.methods;
  useEffect(() => {
    if (!methods.length) return;
    const ok = methods.find((m: any) => m.code === paymentMethod);
    if (!ok) setPaymentMethod(methods[0].code);
  }, [methods, paymentMethod]);

  const method = methods.find((m: any) => m.code === paymentMethod) || null;
  const leone = fx && fx.sle_per_usd ? n(fx.sle_per_usd) : 0;
  const allowedCurrencies: string[] = method
    ? method.currencies.filter((c: string) => c === "SLE" || (leone && fx.rates && fx.rates[c]))
    : ["SLE"];

  useEffect(() => {
    if (!allowedCurrencies.includes(payCurrency)) setPayCurrency(allowedCurrencies[0] || "SLE");
  }, [allowedCurrencies, payCurrency]);

  const toCurrency = (nleValue: number, code: string) => {
    if (code === "SLE" || !leone || !fx || !fx.rates || !fx.rates[code]) return nleValue;
    return (nleValue / leone) * n(fx.rates[code]);
  };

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

  const lotById: any = {};
  lots.forEach((l: any) => {
    lotById[l.id] = l;
  });
  const cartLines = cart
    .map((c: any) => ({ lot: lotById[c.id], units: n(c.units) }))
    .filter((x: any) => x.lot);
  const cartCount = cartLines.reduce((sum: number, x: any) => sum + 1, 0);
  const cartTotal = cartLines.reduce((sum: number, x: any) => sum + x.units * n(x.lot.list_price_per_unit), 0);

  const minFor = (lot: any) => Math.min(Math.max(1, n(lot.min_order_units)), n(lot.units_available));
  const clampUnits = (lot: any, v: number) =>
    Math.max(minFor(lot), Math.min(n(lot.units_available), Math.floor(v) || minFor(lot)));

  const openLot = (lot: any) => {
    setSelected(lot);
    const inCart = cart.find((c: any) => c.id === lot.id);
    setUnits(inCart ? n(inCart.units) : minFor(lot));
    setMsg("");
    setGuestOpen(false);
    setGuestDone(false);
  };

  const addToCart = (lot: any, count: number) => {
    const next = cart.filter((c: any) => c.id !== lot.id);
    next.push({ id: lot.id, units: clampUnits(lot, count) });
    setCart(next);
    setSelected(null);
  };

  const setLineUnits = (id: string, count: number) => {
    const lot = lotById[id];
    if (!lot) return;
    setCart(cart.map((c: any) => (c.id === id ? { id, units: clampUnits(lot, count) } : c)));
  };

  const removeLine = (id: string) => setCart(cart.filter((c: any) => c.id !== id));

  const openCart = () => {
    setStep("cart");
    setMsg("");
    setNeedPassword(false);
    setCartOpen(true);
  };

  // ----- placing the order -----

  const placeOrder = async (token: string) => {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`${API_URL}/marketplace/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          items: cartLines.map((x: any) => ({ stockId: x.lot.id, units: x.units })),
          paymentMethod,
          currency: payCurrency,
        }),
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
        setReference("");
        setRefSent(false);
        setCart([]);
        setCartOpen(false);
        setStep("cart");
        load();
      }
    } catch {
      setMsg("Network error. Please try again.");
    }
    setBusy(false);
  };

  const startCheckout = () => {
    if (!buyer) {
      window.location.href = "/buyer/login";
      return;
    }
    const token = getToken();
    if (token) placeOrder(token);
    else {
      setNeedPassword(true);
      setMsg("");
    }
  };

  const confirmPassword = async (e: any) => {
    e.preventDefault();
    if (!password) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`${API_URL}/review/buyer/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: buyer?.phone || buyer?.email || "", password }),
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
      await placeOrder(data.token);
    } catch {
      setMsg("Network error. Please try again.");
      setBusy(false);
    }
  };

  const sendReference = async () => {
    if (!done || reference.trim().length < 3) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`${API_URL}/marketplace/orders/reference`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ orderGroup: done.orderGroup, reference }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(data?.message || "Could not save the reference.");
      else setRefSent(true);
    } catch {
      setMsg("Network error. Please try again.");
    }
    setBusy(false);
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

  const vsMarket = (lot: any) => {
    const m = n(lot.market_price);
    if (!m || lot.sell_unit === "batta") return null;
    const pct = ((n(lot.price_per_base) - m) / m) * 100;
    return { pct, m };
  };

  const whatsapp = config.contact && config.contact.whatsapp ? config.contact.whatsapp : "";
  const chatLink = whatsapp ? waLink(whatsapp, "Hello AgriVault, I have a question about the marketplace.") : "";
  const doneChat =
    whatsapp && done
      ? waLink(
          whatsapp,
          `Hello AgriVault, I placed an order (${done.items.map((x: any) => x.receiptNumber).join(", ")}). Total ${fmtCur(done.payCurrency, n(done.payAmount))} by ${done.method.label}.${reference ? ` Payment reference: ${reference}.` : ""}`
        )
      : "";

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-green-700 text-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">🌾</span>
            <span className="font-bold leading-tight">AgriVault<br />Marketplace</span>
          </Link>
          <nav className="flex items-center gap-3 text-sm">
            <Link href="/market-prices">Prices</Link>
            {buyer ? (
              <Link href="/buyer/dashboard" className="bg-white text-green-700 px-3 py-1.5 rounded-lg font-semibold">My account</Link>
            ) : (
              <>
                <Link href="/buyer/login">Login</Link>
                <Link href="/buyer/register" className="bg-white text-green-700 px-3 py-1.5 rounded-lg font-semibold">Register</Link>
              </>
            )}
            <button onClick={openCart} className="relative bg-green-800 px-3 py-1.5 rounded-lg font-semibold">
              🛒 Cart
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-amber-400 text-green-900 text-xs rounded-full w-5 h-5 flex items-center justify-center">{cartCount}</span>
              )}
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 pb-24">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800">🏬 Available Crops for Sale</h1>
        <p className="text-gray-500 mb-5">Verified, graded, warehouse-stored produce from Sierra Leone farmers. Sold by the bag, with the weight printed on each bag.</p>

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
            <div className="mt-4 flex gap-2 justify-center flex-wrap">
              <Link href="/inquiry" className="bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-semibold">Send an inquiry</Link>
              {chatLink && (
                <a href={chatLink} target="_blank" rel="noreferrer" className="bg-white border border-green-600 text-green-700 px-5 py-2 rounded-lg text-sm font-semibold">Chat on WhatsApp</a>
              )}
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {shown.map((lot: any) => {
              const cmp = vsMarket(lot);
              const perBase = n(lot.price_per_base);
              const inCart = cart.find((c: any) => c.id === lot.id);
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
                      <button onClick={() => addToCart(lot, inCart ? n(inCart.units) : minFor(lot))} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-semibold">
                        {inCart ? "✓ In cart" : "Add to cart"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {chatLink && !selected && !cartOpen && !done && (
        <a
          href={chatLink}
          target="_blank"
          rel="noreferrer"
          className="fixed bottom-4 right-4 z-40 bg-green-500 text-white px-4 py-3 rounded-full shadow-lg font-semibold text-sm"
        >
          💬 WhatsApp us
        </a>
      )}

      {/* ---------- lot details ---------- */}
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
              </div>

              {msg && <p className="text-sm text-red-600 mt-3">{msg}</p>}

              {guestDone ? (
                <div className="mt-4 bg-green-50 rounded-xl p-4 text-sm text-green-900">
                  ✅ Thank you. We have your request and will call you on {gPhone}.
                </div>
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
                  <button onClick={() => addToCart(selected, units)} className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold">
                    🛒 Add {countText(selected, units)} to cart
                  </button>
                  {!buyer && (
                    <button onClick={() => { setGuestOpen(true); setMsg(""); }} className="w-full border border-green-600 text-green-700 py-3 rounded-xl font-semibold">
                      No account? Request a call back
                    </button>
                  )}
                  {chatLink && (
                    <a href={waLink(whatsapp, `Hello AgriVault, I am interested in ${selected.crop_type} ${selected.variety || ""} on the marketplace.`)} target="_blank" rel="noreferrer" className="block text-center w-full border py-3 rounded-xl text-sm font-semibold text-gray-700">
                      💬 Ask us on WhatsApp
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------- cart and checkout ---------- */}
      {cartOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => !busy && setCartOpen(false)}>
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-5">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">{step === "cart" ? "🛒 Your cart" : "Checkout"}</h2>
                <button onClick={() => setCartOpen(false)} className="text-gray-400 text-xl leading-none">✕</button>
              </div>

              {cartLines.length === 0 ? (
                <div className="py-10 text-center text-gray-500 text-sm">
                  Your cart is empty.
                  <div className="mt-3">
                    <button onClick={() => setCartOpen(false)} className="text-green-700 underline">Browse crops</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mt-4 divide-y">
                    {cartLines.map((x: any) => (
                      <div key={x.lot.id} className="py-3">
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-semibold text-gray-800 text-sm">{x.lot.crop_type} {x.lot.variety || ""}</p>
                            <p className="text-xs text-gray-500">{sizeText(x.lot.sell_unit, n(x.lot.unit_size))} per {labelOf(x.lot)} · {nle(x.lot.list_price_per_unit)} each</p>
                          </div>
                          <p className="font-bold text-sm text-green-700 whitespace-nowrap">{nle(x.units * n(x.lot.list_price_per_unit))}</p>
                        </div>
                        {step === "cart" && (
                          <div className="flex items-center gap-2 mt-2">
                            <button onClick={() => setLineUnits(x.lot.id, x.units - 1)} className="w-8 h-8 rounded-lg border">−</button>
                            <span className="w-10 text-center font-semibold">{x.units}</span>
                            <button onClick={() => setLineUnits(x.lot.id, x.units + 1)} className="w-8 h-8 rounded-lg border">+</button>
                            <span className="text-xs text-gray-500">{plural(labelOf(x.lot), x.units)} · {x.units * n(x.lot.unit_size)} {baseUnit(x.lot.sell_unit)}</span>
                            <button onClick={() => removeLine(x.lot.id)} className="ml-auto text-xs text-red-600 underline">Remove</button>
                          </div>
                        )}
                        {step !== "cart" && (
                          <p className="text-xs text-gray-500 mt-1">{countText(x.lot, x.units)} · {x.units * n(x.lot.unit_size)} {baseUnit(x.lot.sell_unit)}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="bg-green-50 rounded-lg p-3 mt-3 flex justify-between text-sm">
                    <span>Total</span>
                    <span className="font-bold text-green-800">{nle(cartTotal)}</span>
                  </div>

                  {step === "checkout" && (
                    <div className="mt-4 space-y-3">
                      <div>
                        <p className="text-sm font-medium text-gray-700 mb-2">How will you pay?</p>
                        {methods.length === 0 ? (
                          <p className="text-xs text-gray-500">AgriVault will tell you how to pay after you order.</p>
                        ) : (
                          <div className="space-y-2">
                            {methods.map((m: any) => (
                              <label key={m.code} className={`flex items-center gap-3 border rounded-lg px-3 py-2 text-sm cursor-pointer ${paymentMethod === m.code ? "border-green-600 bg-green-50" : ""}`}>
                                <input type="radio" name="pay" checked={paymentMethod === m.code} onChange={() => setPaymentMethod(m.code)} />
                                <span className="font-medium">{m.label}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>

                      {allowedCurrencies.length > 1 && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">Pay in</p>
                          <div className="flex gap-2 flex-wrap">
                            {allowedCurrencies.map((c: string) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setPayCurrency(c)}
                                className={`px-3 py-1.5 rounded-full text-sm ${payCurrency === c ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}
                              >
                                {c === "SLE" ? "NLe" : c}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="bg-gray-50 rounded-lg p-3 text-sm">
                        <div className="flex justify-between">
                          <span>You pay</span>
                          <span className="font-bold text-gray-800">{fmtCur(payCurrency, toCurrency(cartTotal, payCurrency))}</span>
                        </div>
                        {payCurrency !== "SLE" && (
                          <p className="text-xs text-gray-500 mt-1">About {nle(cartTotal)}. The exact amount is fixed when you place the order.</p>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">Your lots are held for you for 48 hours. Pay within that time or they are released.</p>
                    </div>
                  )}

                  {msg && <p className="text-sm text-red-600 mt-3">{msg}</p>}

                  {needPassword ? (
                    <form onSubmit={confirmPassword} className="mt-4 space-y-2">
                      <p className="text-sm text-gray-600">Confirm your password to place this order{buyer?.companyName ? ` as ${buyer.companyName}` : ""}.</p>
                      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="Password" autoFocus />
                      <button disabled={busy || !password} className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold disabled:opacity-50">
                        {busy ? "Placing order..." : "Confirm and place order"}
                      </button>
                    </form>
                  ) : step === "cart" ? (
                    <button onClick={() => { setStep("checkout"); setMsg(""); }} className="w-full mt-4 bg-green-600 text-white py-3 rounded-xl font-semibold">
                      Continue to checkout
                    </button>
                  ) : (
                    <div className="mt-4 space-y-2">
                      <button onClick={startCheckout} disabled={busy} className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold disabled:opacity-50">
                        {busy ? "Placing order..." : buyer ? "Place order" : "Log in to place your order"}
                      </button>
                      <button onClick={() => setStep("cart")} className="w-full text-sm text-gray-500 underline">Back to cart</button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------- order placed: how to pay ---------- */}
      {done && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-y-auto p-5">
            <p className="text-xl font-bold text-green-800">✅ Order placed</p>
            <p className="text-sm text-gray-600 mt-1">Your lots are reserved for 48 hours. Complete the payment below.</p>

            <div className="mt-4 divide-y border rounded-lg">
              {done.items.map((x: any) => (
                <div key={x.receiptNumber} className="px-3 py-2 text-sm flex justify-between gap-3">
                  <span>{x.units} {plural(x.unitLabel, x.units)} {x.crop} <span className="text-xs text-gray-400">({x.unitSize} {x.baseUnit} each)</span></span>
                  <span className="font-medium whitespace-nowrap">{nle(x.total)}</span>
                </div>
              ))}
            </div>

            <div className="bg-green-50 rounded-xl p-4 mt-4">
              <p className="text-xs text-green-700">Amount to pay</p>
              <p className="text-2xl font-bold text-green-900">{fmtCur(done.payCurrency, n(done.payAmount))}</p>
              {done.payCurrency !== "SLE" && <p className="text-xs text-green-700">Same as {nle(done.total)}</p>}
              <p className="text-sm font-semibold text-gray-800 mt-3">Pay by {done.method.label}</p>
              {done.method.accountName && <p className="text-sm text-gray-700">Name: {done.method.accountName}</p>}
              {done.method.accountNumber && <p className="text-lg font-bold text-gray-900 tracking-wide">{done.method.accountNumber}</p>}
              {done.method.instructions && <p className="text-sm text-gray-700 mt-2 whitespace-pre-line">{done.method.instructions}</p>}
              <p className="text-xs text-gray-500 mt-2">Order reference: {done.items.map((x: any) => x.receiptNumber).join(", ")}</p>
            </div>

            {done.method.kind !== "cash" && (
              <div className="mt-4">
                <p className="text-sm font-medium text-gray-700 mb-1">Already paid? Enter your payment reference</p>
                {refSent ? (
                  <p className="text-sm text-green-700">✅ Saved. AgriVault will confirm your payment shortly.</p>
                ) : (
                  <div className="flex gap-2">
                    <input value={reference} onChange={(e) => setReference(e.target.value)} className="flex-1 px-3 py-2 border rounded-lg text-sm" placeholder="e.g. mobile money transaction ID" />
                    <button onClick={sendReference} disabled={busy || reference.trim().length < 3} className="bg-green-600 text-white px-4 rounded-lg text-sm disabled:opacity-50">Send</button>
                  </div>
                )}
                {msg && <p className="text-sm text-red-600 mt-2">{msg}</p>}
              </div>
            )}

            <div className="mt-4 space-y-2">
              {doneChat && (
                <a href={doneChat} target="_blank" rel="noreferrer" className="block text-center w-full bg-green-500 text-white py-3 rounded-xl font-semibold">
                  💬 Message AgriVault on WhatsApp
                </a>
              )}
              <Link href="/buyer/dashboard" className="block text-center w-full border border-green-600 text-green-700 py-3 rounded-xl font-semibold">View my orders</Link>
              <button onClick={() => setDone(null)} className="w-full text-sm text-gray-500 underline">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
