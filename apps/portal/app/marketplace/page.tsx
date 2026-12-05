"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { nle } from "@/lib/currency";
import { baseUnit, gradeLabel, gradeNote, plural, sizeText, unitLabel } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const TOKEN_KEY = "agri_buyer_receipts_token";
const NAME_KEY = "agri_buyer_receipts_name";

const n = (v: any) => Number(v) || 0;

const EMOJI: Record<string, string> = {
  rice: "🌾", cassava: "🥔", groundnut: "🥜", maize: "🌽", cocoa: "🍫", coffee: "☕",
  pepper: "🌶️", "palm oil": "🛢️", beans: "🫘", ginger: "🫚", "sweet potato": "🍠",
};
const emojiFor = (crop: string) => EMOJI[String(crop || "").toLowerCase()] || "🌱";

function readBuyer(): any {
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
  const [lots, setLots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [crop, setCrop] = useState("");
  const [sort, setSort] = useState("newest");
  const [buyer, setBuyer] = useState<any>(null);

  const [selected, setSelected] = useState<any>(null);
  const [units, setUnits] = useState(1);
  const [needPassword, setNeedPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState<any>(null);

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

  const crops = useMemo(
    () => Array.from(new Set(lots.map((l) => l.crop_type).filter(Boolean))).sort() as string[],
    [lots]
  );

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = lots.filter(
      (l) =>
        (!crop || l.crop_type === crop) &&
        (!q || `${l.crop_type || ""} ${l.variety || ""} ${l.warehouse_location || ""}`.toLowerCase().includes(q))
    );
    const by: Record<string, (a: any, b: any) => number> = {
      price_asc: (a, b) => n(a.price_per_base) - n(b.price_per_base),
      price_desc: (a, b) => n(b.price_per_base) - n(a.price_per_base),
      weight_desc: (a, b) => n(b.net_weight_kg) - n(a.net_weight_kg),
      newest: (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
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

  const confirmPassword = async (e: React.FormEvent) => {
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

  const sendGuest = async (e: React.FormEvent) => {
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
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800">🏬 Available Crops for
