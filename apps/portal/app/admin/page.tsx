"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { nle } from "@/lib/currency";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const nothing: any = null;
const n = (v: any) => Number(v) || 0;
const kg = (v: any) => `${n(v).toLocaleString(undefined, { maximumFractionDigits: 0 })} kg`;
const count = (v: any) => n(v).toLocaleString();

export default function AdminDashboard() {
  const [stats, setStats] = useState(nothing);
  const [warehouses, setWarehouses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = async () => {
    try {
      const [s, w] = await Promise.all([
        fetch(`${API_URL}/dashboard/stats`, { cache: "no-store" }),
        fetch(`${API_URL}/warehouses`, { cache: "no-store" }),
      ]);
      if (s.ok) {
        setStats(await s.json());
        setFailed(false);
      } else setFailed(true);
      const wd = await w.json().catch(() => []);
      setWarehouses(Array.isArray(wd) ? wd.length : 0);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  if (loading)
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  const s = stats || {};
  const f = s.farmers || {};
  const r = s.receipts || {};
  const sf = s.storageFees || {};
  const t = s.trading || {};
  const inv = s.inventory || {};
  const fin = s.financing || {};
  const mk = s.marketplace || {};

  const groups = [
    {
      title: "Farmers and intake",
      cards: [
        { label: "Farmers", value: count(f.total), icon: "👨‍🌾", href: "/admin/farmers" },
        { label: "Receipts", value: count(r.total), icon: "📋", href: "/admin/receipts" },
        { label: "Quantity received", value: r.quantity || kg(r.kg), icon: "⚖️", href: "/admin/receipts" },
        { label: "Value of receipts", value: nle(r.value), icon: "💰", href: "/admin/receipts" },
        { label: "Warehouses", value: count(warehouses), icon: "🏭", href: "/admin/warehouses" },
      ],
    },
    {
      title: "Trading and marketplace",
      cards: [
        { label: "Receipts waiting to be bought", value: count(r.waitingToBuy), icon: "🧾", href: "/admin/trading" },
        { label: "In stock", value: `${count(inv.items)} lots · ${inv.quantity || kg(inv.kg)}`, icon: "📦", href: "/admin/trading" },
        { label: "Stock value", value: nle(inv.value), icon: "🏷️", href: "/admin/trading" },
        { label: "Trading profit", value: nle(t.profit), icon: "💹", href: "/admin/trading" },
        { label: "Marketplace orders waiting", value: count(mk.ordersWaiting), icon: "🛍️", href: "/admin/marketplace" },
      ],
    },
    {
      title: "Money",
      cards: [
        { label: "Paid to farmers", value: nle(s.payments && s.payments.total), icon: "💵", href: "/admin/payments" },
        { label: "Storage fees due", value: nle(sf.due), icon: "🏦", href: "/admin/storage-fees" },
        { label: "Storage fees collected", value: nle(sf.collected), icon: "✅", href: "/admin/storage-fees" },
        { label: "Input financing out", value: nle(fin.invested), icon: "🌱", href: "/admin/financing" },
        { label: "Total revenue", value: nle(s.totalRevenue), icon: "📈", href: "/admin/revenue" },
      ],
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center gap-3 flex-wrap mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard Overview</h1>
        <button onClick={load} className="text-sm bg-gray-100 px-3 py-2 rounded-lg">🔄 Refresh</button>
      </div>

      {failed && (
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
          Could not load the figures. The server may be waking up. Tap Refresh in a few seconds.
        </div>
      )}

      {n(r.waitingToBuy) > 0 && (
        <Link href="/admin/trading" className="block bg-orange-50 border border-orange-200 text-orange-900 rounded-xl px-4 py-3 mb-6 text-sm">
          🧾 <b>{count(r.waitingToBuy)}</b> farmer receipt(s) are waiting to be bought into stock. Open Trading →
        </Link>
      )}

      {groups.map((g) => (
        <div key={g.title} className="mb-8">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">{g.title}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {g.cards.map((card) => (
              <Link key={card.label} href={card.href} className="bg-white rounded-xl shadow p-5 hover:shadow-md">
                <div className="text-2xl mb-2">{card.icon}</div>
                <p className="text-gray-500 text-sm">{card.label}</p>
                <p className="text-xl font-bold text-gray-800">{card.value}</p>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
